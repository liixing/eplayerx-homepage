import { defaultCache, putCached, reportCache, runInBackground } from "../edge-cache.js";
import { withMatchTitles } from "./match-titles.js";
import { metadataLanguage, hasMediaLanguages, localizeMediaPayload, enrichWithImages } from "../media-languages.js";
import { Hono, type Context } from "hono";
import { selectTextlessPoster, type TmdbImagesPayload } from "../crawler/tmdb-enrich.js";
import { tmdb } from "./client.js";
import { getExtraReviews, reviewStorage } from "../reviews/cache.js";
import { sortReviews } from "../reviews/sort.js";
import { parseReviewContext } from "../reviews/providers.js";

import trailerRoutes from "./trailers.js";
import trailerPlayback from "./trailer-playback.js";
import episodeGroups from "./episode-groups.js";

const tmdbApp = new Hono();

function mediaJson(c: Context, payload: unknown, type?: "movie" | "tv", onArtworkFailure?: () => void) {
  if (!hasMediaLanguages(c)) return c.json(payload);
  if (payload === undefined) throw new Error("Missing TMDB response body");
  return localizeMediaPayload(payload, c, type, onArtworkFailure).then(localized => c.json(localized));
}

tmdbApp.route("/", trailerRoutes);
tmdbApp.route("/", trailerPlayback);
tmdbApp.route("/", episodeGroups);

/** Bump to drop Cache API entries after cached response-shape changes. */
const TMDB_CACHE_EPOCH = "20261121-textless-poster";

const TMDB_IMAGE_CACHE_CONTROL =
  "public, max-age=31536000, s-maxage=31536000, immutable";

// SWR applies to downstream caches; Cache API misses are coalesced below.
function cacheHeader(maxAgeSeconds: number, swrSeconds: number): string {
  return `public, max-age=${maxAgeSeconds}, s-maxage=${maxAgeSeconds}, stale-while-revalidate=${swrSeconds}`;
}

/** Per-surface TTLs — matched to how often TMDB data actually changes. */
const CACHE = {
  /** find, external_ids, genre lists */
  immutable: cacheHeader(2_592_000, 604_800),
  /** poster/backdrop/logo lists */
  artwork: cacheHeader(21_600, 3_600),
  /** movie/tv/collection/person details */
  details: cacheHeader(604_800, 86_400),
  /** cast & crew */
  credits: cacheHeader(604_800, 86_400),
  /** recommendations — shift more often than static metadata */
  similar: cacheHeader(86_400, 21_600),
  /** trailers/clips occasionally added */
  videos: cacheHeader(259_200, 43_200),
  /** user reviews trickle in */
  reviews: cacheHeader(86_400, 21_600),
  combinedReviews: cacheHeader(300, 60),
  /** episode lists for airing shows */
  season: cacheHeader(43_200, 10_800),
  /** filmography pages */
  personCredits: cacheHeader(259_200, 43_200),
  /** popular / top_rated charts */
  charts: cacheHeader(86_400, 21_600),
  /** trending week window */
  trendingWeek: cacheHeader(86_400, 21_600),
  /** trending day window */
  trendingDay: cacheHeader(10_800, 3_600),
  /** release calendars */
  upcoming: cacheHeader(43_200, 10_800),
  onTheAir: cacheHeader(43_200, 10_800),
  /** filtered home-feed discover queries */
  discover: cacheHeader(21_600, 3_600),
  /** same query → same results for a long window */
  search: cacheHeader(86_400, 21_600),
} as const;

/** Strip the parent mount prefix so matchers work inside `app.route("/tmdb", …)`. */
function tmdbApiPath(rawPath: string): string {
  if (rawPath.startsWith("/tmdb/")) {
    return rawPath.slice("/tmdb".length);
  }
  if (rawPath === "/tmdb") {
    return "/";
  }
  return rawPath;
}

function isArtworkList(path: string): boolean {
  return path === "/movie/images" || path === "/tv/images" || path === "/tv/season/images";
}

function cacheControlForRequest(c: Context, path: string): string | null {
  if (path.startsWith("/image/")) return null;

  if (
    path === "/find" ||
    /^\/genre\/(movie|tv)\/list$/.test(path) ||
    /^\/(movie|tv)\/external_ids$/.test(path)
  ) {
    return CACHE.immutable;
  }

  if (isArtworkList(path)) {
    return CACHE.artwork;
  }

  if (
    /^\/(movie|tv)\/details$/.test(path) ||
    path === "/collection/details" ||
    path === "/person/details"
  ) {
    return CACHE.details;
  }

  if (/^\/(movie|tv)\/credits$/.test(path)) {
    return CACHE.credits;
  }

  if (/^\/(movie|tv)\/similar$/.test(path)) {
    return CACHE.similar;
  }

  if (/^\/(movie|tv)\/videos$/.test(path)) {
    return CACHE.videos;
  }

  if (/^\/(movie|tv)\/reviews$/.test(path)) {
    return c.req.query("sources") === "all" ? CACHE.combinedReviews : CACHE.reviews;
  }

  if (path === "/tv/season/details" || path === "/tv/episode_groups" || path === "/tv/episode_group") {
    return CACHE.season;
  }

  if (path === "/person/movie_credits" || path === "/person/tv_credits") {
    return CACHE.personCredits;
  }

  if (/^\/(movie|tv)\/(popular|top_rated)$/.test(path)) {
    return CACHE.charts;
  }

  if (path === "/movie/upcoming") {
    return CACHE.upcoming;
  }

  if (path === "/tv/on_the_air") {
    return CACHE.onTheAir;
  }

  if (path.startsWith("/trending/")) {
    const timeWindow = c.req.query("timeWindow");
    return timeWindow === "week" ? CACHE.trendingWeek : CACHE.trendingDay;
  }

  if (path.startsWith("/discover/")) {
    return CACHE.discover;
  }

  if (path.startsWith("/search/")) {
    return CACHE.search;
  }

  return null;
}

type BufferedResponse = { body: ArrayBuffer | null; init: ResponseInit };

async function bufferResponse(response: Response): Promise<BufferedResponse> {
  const headers = new Headers(response.headers);
  // Hono applies the current request's CORS headers when assigning its response.
  headers.delete("Access-Control-Allow-Origin");
  return {
    body: response.body ? await response.arrayBuffer() : null,
    init: { status: response.status, statusText: response.statusText, headers: [...headers] },
  };
}

const pendingResponses = new Map<string, Promise<BufferedResponse>>();

function normalizeCacheQuery(c: Context, query: URLSearchParams, path: string) {
  // Only collapse routes whose response does not depend on artwork preferences.
  const idOnly = isArtworkList(path) || /^\/(movie|tv)\/external_ids$/.test(path) || path === "/tv/episode_groups";
  const metadataOnly = /^\/(movie|tv)\/(details|credits|videos)$/.test(path)
    || path === "/person/details" || path === "/tv/season/details" || /^\/genre\/(movie|tv)\/list$/.test(path);
  if (idOnly || metadataOnly) {
    const season = path.startsWith("/tv/season/");
    for (const key of new Set(query.keys())) {
      if (key !== "id" && !(season && key === "seasonNumber")) query.delete(key);
    }
    if (metadataOnly) query.set("language", metadataLanguage(c));
    return false;
  }

  if (/^\/trending\/(movie|tv|all)$/.test(path)) {
    const timeWindow = query.getAll("timeWindow");
    if (timeWindow.length === 1 && (!timeWindow[0] || timeWindow[0] === "day")) {
      query.delete("timeWindow");
    }
  }
  // Discover forwards arbitrary filters to TMDB and must keep its original query.
  if (/^\/trending\/(movie|tv)$|^\/(movie|tv)\/(popular|top_rated)$|^\/search\/(keyword|person)$/.test(path)) {
    const page = query.getAll("page");
    if (page.length === 1 && (!page[0] || page[0] === "1")) query.delete("page");
    query.delete("limit");
  }
  return hasMediaLanguages(c);
}

// Refresh a busy first page during its final fresh minute. Never extend the
// freshness window or replace a good list with a partial upstream response.
let nextRefreshAt = 0;
function refreshExpiringChart(c: Context, path: string, cache: Cache, key: Request, hit: Response, cacheControl: string) {
  if (c.req.method !== "GET" || Date.now() < nextRefreshAt || pendingResponses.size > 0) return;
  if (!/^\/(trending\/(tv|movie)|(movie|tv)\/top_rated|tv\/on_the_air)$/.test(path)) return;
  if ((c.req.query("page") || "1") !== "1") return;
  const ttl = Number(hit.headers.get("Cache-Control")?.match(/s-maxage=(\d+)/)?.[1]);
  const age = Number(hit.headers.get("Age"));
  if (!(age > 0 && ttl > age && ttl - age <= 60)) return;

  const url = new URL(c.req.url);
  url.pathname = path;
  const refresh = async () => {
    const fresh = await tmdbApp.request(url.href);
    if (!fresh.ok || fresh.headers.get("Cache-Control") === "no-store") return;
    const body = await fresh.text();
    const { results } = JSON.parse(body);
    if (!Array.isArray(results) || !results.length ||
        !results.every(item => item?.trailer && typeof item.hasNoLogoPoster === "boolean")) return;
    const headers = new Headers(fresh.headers);
    headers.set("Cache-Control", cacheControl);
    await putCached(cache, key, new Response(body, { headers }));
  };
  try {
    const ctx = c.executionCtx;
    nextRefreshAt = Date.now() + 60_000;
    ctx.waitUntil(refresh().catch(() => {}));
  } catch {
    // Standalone requests without waitUntil skip the optional refresh.
  }
}

export async function tmdbCacheMiddleware(c: Context, next: () => Promise<void>) {
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    return next();
  }

  const path = tmdbApiPath(c.req.path);
  const cacheControl = cacheControlForRequest(c, path);
  if (!cacheControl) {
    return next();
  }

  const started = Date.now();
  const cache = defaultCache();
  const epoch = cacheControl === CACHE.artwork
    ? "20261019-artwork-6h"
    : path === "/tv/on_the_air" ? `${TMDB_CACHE_EPOCH}-artwork-retry-v1`
    : /^\/(movie|tv)\/reviews$/.test(path)
    ? "20261113-reviews-seasons-v5"
    : path === "/trending/tv" || path === "/trending/movie"
    ? `${TMDB_CACHE_EPOCH}-ratings-v2`
    : path === "/search/scrape"
    ? "20260930-scrape-localized-matching-v2"
    : path === "/tv/season/details" ? "20260826-season-aggregate-credits" : TMDB_CACHE_EPOCH;
  const cacheUrl = new URL(c.req.url);
  const localized = normalizeCacheQuery(c, cacheUrl.searchParams, path);
  cacheUrl.searchParams.set("_cache_version", localized ? `${epoch}-media-languages-v4` : epoch);
  cacheUrl.searchParams.sort();
  const cacheKey = new Request(cacheUrl, {
    method: "GET",
  });
  if (cache) {
    const hit = await cache.match(cacheKey).catch(() => undefined);
    if (hit) {
      refreshExpiringChart(c, path, cache, cacheKey, hit, cacheControl);
      const headers = new Headers(hit.headers);
      headers.delete("Access-Control-Allow-Origin");
      headers.set("Cache-Control", hit.headers.get("Cache-Control") ?? cacheControl);
      c.res = new Response(c.req.method === "HEAD" ? null : hit.body, {
        status: hit.status,
        headers,
      });
      reportCache(c, "HIT", started);
      return;
    }
  }

  if (c.req.method === "HEAD") {
    await next();
    c.header("Cache-Control", c.res.ok ? (c.res.headers.get("Cache-Control") ?? cacheControl) : "no-store");
    return;
  }
  let job = pendingResponses.get(cacheKey.url);
  const status = job ? "COALESCED" : cache ? "MISS" : "BYPASS";
  if (!job) {
    if (pendingResponses.size >= 64) {
      return c.json({ error: "Busy" }, 503, { "Cache-Control": "no-store", "Retry-After": "5" });
    }
    const release = () => {
      if (pendingResponses.get(cacheKey.url) === job) pendingResponses.delete(cacheKey.url);
    };
    job = (async () => {
      let writing = false;
      try {
        await next();
        c.header("Cache-Control", c.res.ok ? (c.res.headers.get("Cache-Control") ?? cacheControl) : "no-store");
        const response = await bufferResponse(c.res);
        if (cache && c.res.ok && c.res.headers.get("Cache-Control") !== "no-store") {
          // Keep the buffered result available to waiters until the cache is readable.
          const write = putCached(cache, cacheKey, new Response(response.body, response.init)).finally(release);
          writing = runInBackground(c, write);
          if (!writing) await write;
        }
        return response;
      } finally {
        if (!writing) release();
      }
    })();
    pendingResponses.set(cacheKey.url, job);
  }
  // A Worker response stream belongs to one request. Each waiter gets its own.
  const { body, init } = await job;
  c.res = new Response(body, init);
  reportCache(c, status, started);
}

function mergeWithoutGenres(upstream: URL, ids: string[]) {
	const excluded = new Set(
		(upstream.searchParams.get("without_genres") ?? "")
			.split(",")
			.map((id) => id.trim())
			.filter(Boolean),
	);
	for (const id of ids) excluded.add(id);
	upstream.searchParams.set("without_genres", [...excluded].join(","));
}

/** Stale homepage clients still hit the unfiltered ja/ko/es popularity URLs. */
function applyHomepageDramaDefaults(path: string, upstream: URL) {
	if (path !== "/3/discover/tv") return;
	if (upstream.searchParams.get("with_genres") === "16") return;

	const language = upstream.searchParams.get("with_original_language");
	const sort = upstream.searchParams.get("sort_by");

	if (language === "ja") {
		mergeWithoutGenres(upstream, ["16", "10762"]);
		return;
	}

	if (language === "ko") {
		mergeWithoutGenres(upstream, ["16", "10762", "10764"]);
		return;
	}

	if (
		language === "es" &&
		sort === "popularity.desc" &&
		!upstream.searchParams.has("with_genres") &&
		!upstream.searchParams.has("vote_count.gte")
	) {
		upstream.searchParams.set("with_genres", "18");
		mergeWithoutGenres(upstream, ["16", "10762", "10764"]);
		upstream.searchParams.set("vote_count.gte", "20");
		if (!upstream.searchParams.has("first_air_date.gte")) {
			upstream.searchParams.set("first_air_date.gte", "2018-01-01");
		}
	}
}

async function proxyTmdbDiscover(c: Context, path: string) {
  if (!process.env.TMDB_API_TOKEN) {
    throw new Error("TMDB_API_TOKEN is not set");
  }

  const requestUrl = new URL(c.req.url);
  const upstream = new URL(
    path,
    process.env.PUBLIC_TMDB_API_BASE_URL || "https://api.themoviedb.org"
  );

  for (const [key, value] of requestUrl.searchParams.entries()) {
    if (!["metadataLanguage", "posterLanguage", "logoLanguage"].includes(key)) upstream.searchParams.append(key, value);
  }

  if (c.req.query("metadataLanguage")) upstream.searchParams.set("language", metadataLanguage(c));
  applyHomepageDramaDefaults(path, upstream);

  const response = await fetch(upstream, {
    headers: {
      accept: "application/json",
      Authorization: `Bearer ${process.env.TMDB_API_TOKEN}`,
    },
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    return c.json({ error: data }, 500);
  }

  const page = Number.parseInt(requestUrl.searchParams.get("page") || "1", 10);
  const language = requestUrl.searchParams.get("language") || "en";
  const mediaType = path.endsWith("/movie") ? "movie" : "tv";
  if (
    page === 1 &&
    data &&
    typeof data === "object" &&
    Array.isArray((data as { results?: unknown }).results) &&
    (data as { results: unknown[] }).results.length > 0
  ) {
    const results = (data as { results: Record<string, unknown>[] }).results;
    const top = results.slice(0, 20);
    const rest = results.slice(20);
    const enriched = hasMediaLanguages(c) ? top : await enrichWithImages(top, language, mediaType);
    return mediaJson(c, { ...(data as object), results: [...enriched, ...rest] }, mediaType);
  }

  return mediaJson(c, data, mediaType);
}

// Isolate-local coalescing; successful responses are also cached at the edge.
const scrapeSearches = new Map<string, Promise<BufferedResponse>>();

tmdbApp.get("/search/scrape", async (c) => {
  const query = (c.req.query("query") ?? "").trim().replace(/\s+/g, " ");
  const language = metadataLanguage(c, "en-US");
  const type = c.req.query("type") || "all";
  const matching = c.req.query("match") === "1";
  const year = c.req.query("year");
  if (year && !/^(19|20)\d{2}$/.test(year)) return c.json({ error: "Invalid year" }, 400);
  if (!query || query.length > 200 || !["movie", "tv", "all"].includes(type) || !/^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/.test(language)) {
    return c.json({ error: "Invalid query, language or type" }, 400);
  }
  const key = JSON.stringify([query, language, type, matching, year]);
  let pending = scrapeSearches.get(key);
  if (!pending) {
    pending = (async () => {
      const types = type === "all" ? ["movie", "tv"] as const : [type as "movie" | "tv"];
      // Only retry an unmatched localized search; fallback results still need localized details.
      const searchLanguages = matching && language !== "en-US" ? [language, "en-US"] : [language];
      const localizedDetails = new Map<string, ReturnType<typeof withMatchTitles>>();
      for (const searchLanguage of searchLanguages) {
        const responses = await Promise.all(types.map(async (mediaType) => {
          const result = await tmdb.GET(mediaType === "movie" ? "/3/search/movie" : "/3/search/tv", {
            params: { query: { query, language: searchLanguage, page: 1, include_adult: false, ...(mediaType === "movie" && year ? { year } : {}) } },
          });
          return { mediaType, result };
        }));
        const failure = responses.find(({ result }) => !result.response.ok);
        if (failure) {
          const status = failure.result.response.status === 429 ? 429 : 502;
          const headers: Record<string, string> = { "Cache-Control": "no-store" };
          const retry = failure.result.response.headers.get("Retry-After");
          if (retry) headers["Retry-After"] = retry;
          return Response.json({ error: "TMDB search unavailable" }, { status, headers });
        }
        let results: Record<string, any>[] = responses.flatMap(({ mediaType, result }) =>
          (result.data?.results ?? []).map(item => ({ ...item, media_type: mediaType }))
        ).sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
        if (matching) {
          // Match Swift's case-insensitive folding for sharp S and final sigma too.
          const normalized = (title: string) => title.normalize("NFKD").toLowerCase().replace(/ß/g, "ss").replace(/ς/g, "σ").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, "");
          const wanted = normalized(query);
          const names = (item: Record<string, any>) => [item.title, item.name, item.original_title, item.original_name].filter((name): name is string => typeof name === "string");
          const eligible = results.filter(item => item.media_type === "tv" || !year || item.release_date?.startsWith(year));
          const exact = eligible.filter(item => names(item).some(title => normalized(title) === wanted));
          const localizedMatch = searchLanguage === language && exact.length > 0;
          const candidates = localizedMatch ? [] : exact.length ? exact : eligible;
          results = localizedMatch ? exact.map(item => ({ ...item, match_titles: names(item) })) : [];
          // Bound upstream fanout; unrelated fuzzy results never become automatic matches.
          for (let offset = 0; offset < candidates.length; offset += 5) {
            const batch = await Promise.all(candidates.slice(offset, offset + 5).map(async item => {
              const type = item.media_type as "movie" | "tv";
              const detailKey = `${type}/${item.id}`;
              let details = localizedDetails.get(detailKey);
              if (!details) {
                const result = type === "movie"
                  ? await tmdb.GET(`/3/movie/${Number(item.id)}`, { params: { path: { movie_id: Number(item.id) }, query: { language, append_to_response: "alternative_titles,translations" } } })
                  : await tmdb.GET(`/3/tv/${Number(item.id)}`, { params: { path: { series_id: Number(item.id) }, query: { language, append_to_response: "alternative_titles,translations" } } });
                if (!result.response.ok) return { failure: result.response };
                details = withMatchTitles(result.data);
                localizedDetails.set(detailKey, details);
              }
              const matchTitles = [...new Set([...names(item), ...details.match_titles])];
              return { item: matchTitles.some(title => normalized(title) === wanted)
                ? { ...details, media_type: type, match_titles: matchTitles } : null };
            }));
            const failure = batch.find(result => result.failure)?.failure;
            if (failure) {
              const headers: Record<string, string> = { "Cache-Control": "no-store" };
              const retry = failure.headers.get("Retry-After"); if (retry) headers["Retry-After"] = retry;
              return Response.json({ error: "TMDB metadata unavailable" }, { status: failure.status === 429 ? 429 : 502, headers });
            }
            results.push(...batch.flatMap(result => result.item ? [result.item] : []));
          }
        }
        if (results.length || !matching) return Response.json(results, { headers: {
          "Cache-Control": results.length ? CACHE.search : cacheHeader(300, 0),
        } });
      }
      return Response.json([], { headers: { "Cache-Control": cacheHeader(300, 0) } });
    })()
      .catch(() => Response.json({ error: "TMDB search unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } }))
      .then(bufferResponse);
    scrapeSearches.set(key, pending);
  }
  try {
    const { body, init } = await pending;
    return new Response(body, init);
  } finally {
    if (scrapeSearches.get(key) === pending) scrapeSearches.delete(key);
  }
});

tmdbApp.get("/search/keyword", async (c) => {
  const query = c.req.query("query") || "";
  const page = Number.parseInt(c.req.query("page") || "1");
  const language = metadataLanguage(c, "en-US");
  const result = await tmdb.GET("/3/search/multi", {
    params: {
      query: {
        query,
        page,
        language,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data?.results);
});

tmdbApp.get("/search/person", async (c) => {
  const query = c.req.query("query") || "";
  const page = Number.parseInt(c.req.query("page") || "1", 10);
  const language = metadataLanguage(c, "en-US");
  const result = await tmdb.GET("/3/search/person", {
    params: {
      query: {
        query,
        page,
        language,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data?.results);
});

tmdbApp.get("/genre/tv/list", async (c) => {
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET("/3/genre/tv/list", {
    params: {
      query: {
        language,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data?.genres || []);
});

tmdbApp.get("/genre/movie/list", async (c) => {
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET("/3/genre/movie/list", {
    params: {
      query: {
        language,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data?.genres || []);
});


function withDetailPosterArtwork<T extends object>(data: T | undefined) {
  const { images, ...details } = (data ?? {}) as T & { images?: TmdbImagesPayload };
  const noLogoPoster = selectTextlessPoster(images?.posters) ?? null;
  return { ...details, noLogoPoster, hasNoLogoPoster: !!noLogoPoster };
}

tmdbApp.get("/movie/details", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/movie/${Number(id)}`, {
    params: {
      query: {
        language,
        append_to_response: "release_dates,images",
        include_image_language: "null",
      },
      path: {
        movie_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(withDetailPosterArtwork(result.data));
});

tmdbApp.get("/movie/images", async (c) => {
  const id = c.req.query("id") || "";
  const result = await tmdb.GET(`/3/movie/${Number(id)}/images`, {
    params: {
      path: {
        movie_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/movie/external_ids", async (c) => {
  const id = c.req.query("id") || "";
  const result = await tmdb.GET(`/3/movie/${Number(id)}/external_ids`, {
    params: {
      path: {
        movie_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/find", async (c) => {
  const id = c.req.query("id") || "";
  const externalSource = c.req.query("external_source") || "imdb_id";
  const language = c.req.query("language");

  if (!id) {
    return c.json({ error: "id is required" }, 400);
  }

  const result = await tmdb.GET(`/3/find/${id}`, {
    params: {
      query: {
        external_source: externalSource as
          | ""
          | "imdb_id"
          | "facebook_id"
          | "instagram_id"
          | "tvdb_id"
          | "tiktok_id"
          | "twitter_id"
          | "wikidata_id"
          | "youtube_id",
        ...(language ? { language } : {}),
      },
      path: {
        external_id: id,
      },
    },
  });

  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/movie/credits", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/movie/${Number(id)}/credits`, {
    params: {
      query: {
        language,
      },
      path: {
        movie_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/movie/similar", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/movie/${Number(id)}/recommendations`, {
    params: {
      query: {
        language,
      },
      path: {
        movie_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data, "movie");
});

/** ISO 639-1 only. Regional tags like zh-CN make TMDB drop other languages. */
const VIDEO_INCLUDE_LANGUAGES =
  "en,zh,ja,ko,fr,de,es,pt,it,ru,ar,hi,th,id,vi,tr,pl,nl,sv,cs,uk,null";
const VIDEO_INCLUDE_LANGUAGE_SET = new Set(VIDEO_INCLUDE_LANGUAGES.split(","));

function videoLanguagePrimary(language: string): string {
  return language.trim().toLowerCase().split(/[-_]/)[0] ?? "";
}

function includeVideoLanguage(language: string): string {
  const primary = videoLanguagePrimary(language);
  if (!primary || VIDEO_INCLUDE_LANGUAGE_SET.has(primary)) {
    return VIDEO_INCLUDE_LANGUAGES;
  }
  return `${primary},${VIDEO_INCLUDE_LANGUAGES}`;
}

function preferClientLanguageVideos<T extends { iso_639_1?: string }>(
  results: T[] | undefined,
  language: string,
): T[] {
  if (!results?.length) return results ?? [];
  const primary = videoLanguagePrimary(language);
  if (!primary) return results;
  const matched: T[] = [];
  const rest: T[] = [];
  for (const video of results) {
    if ((video.iso_639_1 ?? "").toLowerCase() === primary) {
      matched.push(video);
    } else {
      rest.push(video);
    }
  }
  return matched.length === 0 ? results : [...matched, ...rest];
}

/** Most TMDB reviews are English; fall back when the client language has none. */
for (const type of ["movie", "tv"] as const) {
  tmdbApp.get(`/${type}/reviews`, async (c) => {
    const id = Number(c.req.query("id") || "");
    if (!Number.isSafeInteger(id) || id <= 0) {
      return c.json({ error: "invalid id" }, 400);
    }
    const language = metadataLanguage(c, "en-US");
    const allSources = c.req.query("sources") === "all";
    const rawSeason = c.req.query("season");
    const season = rawSeason === undefined ? undefined : Number(rawSeason);
    if (rawSeason !== undefined && (type !== "tv" || !/^\d+$/.test(rawSeason) || !Number.isSafeInteger(season) || season! > 1000)) {
      return c.json({ error: "invalid season" }, 400);
    }
    const context = parseReviewContext(c.req.query("context"), type, season, language);
    const deadline = allSources ? AbortSignal.timeout(10_000) : undefined;
    const fetchReviews = (lang: string) =>
      type === "movie"
        ? tmdb.GET(`/3/movie/${id}/reviews`, { params: { query: { language: lang }, path: { movie_id: id } }, signal: deadline })
        : tmdb.GET(`/3/tv/${id}/reviews`, { params: { query: { language: lang }, path: { series_id: id } }, signal: deadline });
    const tmdbReviews = (async () => {
      let result = await fetchReviews(language);
      if (result.response.status === 200 && !result.data?.results?.length && !language.startsWith("en")) {
        result = await fetchReviews("en-US");
      }
      return result;
    })().catch(() => null);
    const extraReviews = allSources ? getExtraReviews(type, id, reviewStorage((c.env as { ASSETS?: R2Bucket })?.ASSETS), job => {
      try { c.executionCtx.waitUntil(job); } catch { void job; }
    }, 10_000, season, context) : Promise.resolve([]);
    const [result, extra] = await Promise.all([tmdbReviews, extraReviews]);
    if (!result || result.response.status !== 200) {
      if (extra.length) {
        c.header("Cache-Control", cacheHeader(30, 60));
        return c.json({ id, page: 1, total_pages: 1, total_results: extra.length, results: sortReviews(extra) });
      }
      return c.json({ error: result?.error ?? "Reviews temporarily unavailable" }, deadline?.aborted ? 504 : 500);
    }
    if (allSources) {
      const results = sortReviews([...(result.data?.results ?? []), ...extra]);
      // Cold snapshots retry soon; never cache the initial empty add-on for a day.
      c.header("Cache-Control", cacheHeader(extra.length ? 300 : 30, 60));
      return c.json({ ...result.data, results, total_results: (result.data?.total_results ?? 0) + extra.length });
    }
    return c.json({ ...result.data, results: sortReviews(result.data?.results ?? []) });
  });
}

tmdbApp.get("/movie/videos", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/movie/${Number(id)}/videos`, {
    params: {
      // Movie OpenAPI omits include_video_language; TMDB accepts it.
      query: {
        include_video_language: includeVideoLanguage(language),
      } as { language?: string },
      path: {
        movie_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  const data = result.data;
  return c.json({
    ...data,
    results: preferClientLanguageVideos(data?.results, language),
  });
});

tmdbApp.get("/movie/popular", async (c) => {
  const language = metadataLanguage(c, "en");
  const page = Number.parseInt(c.req.query("page") || "1");
  const result = await tmdb.GET("/3/movie/popular", {
    params: {
      query: {
        language,
        page,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }

  return mediaJson(c, result.data, "movie");
});

tmdbApp.get("/movie/top_rated", async (c) => {
  const language = metadataLanguage(c, "en");
  const page = Number.parseInt(c.req.query("page") || "1");
  const result = await tmdb.GET("/3/movie/top_rated", {
    params: {
      query: {
        language,
        page,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  if (page === 1 && result.data?.results?.length) {
    const results = result.data.results as Record<string, unknown>[];
    const top = results.slice(0, 20);
    const rest = results.slice(20);
    const enriched = hasMediaLanguages(c) ? top : await enrichWithImages(top, language, "movie");
    return mediaJson(c, { ...result.data, results: [...enriched, ...rest] }, "movie");
  }
  return mediaJson(c, result.data, "movie");
});

tmdbApp.get("/movie/upcoming", async (c) => {
  const language = metadataLanguage(c, "en");
  const region = c.req.query("region") || "US";
  const result = await tmdb.GET("/3/movie/upcoming", {
    params: {
      query: {
        language,
        region,
      },
    },
  });

  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data, "movie");
});

tmdbApp.get("/collection/details", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/collection/${Number(id)}`, {
    params: {
      query: {
        language,
      },
      path: {
        collection_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data, "movie");
});

tmdbApp.get("/tv/external_ids", async (c) => {
  const id = c.req.query("id") || "";
  const result = await tmdb.GET(`/3/tv/${Number(id)}/external_ids`, {
    params: {
      path: {
        series_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/tv/details", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/tv/${Number(id)}`, {
    params: {
      query: {
        language,
        append_to_response: "content_ratings,images",
        include_image_language: "null",
      },
      path: {
        series_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(withDetailPosterArtwork(result.data));
});

tmdbApp.get("/tv/images", async (c) => {
  const id = c.req.query("id") || "";
  const result = await tmdb.GET(`/3/tv/${Number(id)}/images`, {
    params: {
      path: {
        series_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/tv/season/images", async (c) => {
  const id = c.req.query("id") || "";
  const seasonNumber = c.req.query("seasonNumber") || "";
  const result = await tmdb.GET(
    `/3/tv/${Number(id)}/season/${Number(seasonNumber)}/images`,
    {
      params: {
        path: {
          series_id: Number(id),
          season_number: Number(seasonNumber),
        },
      },
    }
  );
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/tv/season/details", async (c) => {
  const id = c.req.query("id") || "";
  const seasonNumber = c.req.query("seasonNumber") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(
    `/3/tv/${Number(id)}/season/${Number(seasonNumber)}`,
    {
      params: {
        query: {
          language,
          append_to_response: "aggregate_credits",
        },
        path: {
          series_id: Number(id),
          season_number: Number(seasonNumber),
        },
      },
    }
  );
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/tv/credits", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/tv/${Number(id)}/credits`, {
    params: {
      query: {
        language,
      },
      path: {
        series_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/tv/similar", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/tv/${Number(id)}/recommendations`, {
    params: {
      query: {
        language,
      },
      path: {
        series_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data, "tv");
});

tmdbApp.get("/tv/videos", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/tv/${Number(id)}/videos`, {
    params: {
      query: {
        include_video_language: includeVideoLanguage(language),
      },
      path: {
        series_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  const data = result.data;
  return c.json({
    ...data,
    results: preferClientLanguageVideos(data?.results, language),
  });
});

tmdbApp.get("/tv/popular", async (c) => {
  const language = metadataLanguage(c, "en");
  const page = Number.parseInt(c.req.query("page") || "1");
  const result = await tmdb.GET("/3/tv/popular", {
    params: {
      query: {
        language,
        page,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data, "tv");
});

tmdbApp.get("/tv/top_rated", async (c) => {
  const language = metadataLanguage(c, "en");
  const page = Number.parseInt(c.req.query("page") || "1");
  const result = await tmdb.GET("/3/tv/top_rated", {
    params: {
      query: {
        language,
        page,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  if (page === 1 && result.data?.results?.length) {
    const results = result.data.results as Record<string, unknown>[];
    const top = results.slice(0, 20);
    const rest = results.slice(20);
    const enriched = hasMediaLanguages(c) ? top : await enrichWithImages(top, language, "tv");
    return mediaJson(c, { ...result.data, results: [...enriched, ...rest] }, "tv");
  }
  return mediaJson(c, result.data, "tv");
});

tmdbApp.get("/tv/on_the_air", async (c) => {
  const language = metadataLanguage(c, "en");
  const timezone = c.req.query("timezone") || "America/New_York";
  const markIncomplete = () => c.header("Cache-Control", "no-store");
  const result = await tmdb.GET("/3/tv/on_the_air", {
    params: {
      query: {
        language,
        timezone,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  if (result.data?.results?.length) {
    const top = (result.data.results as Record<string, unknown>[]).slice(0, 20);
    const rest = (result.data.results as Record<string, unknown>[]).slice(20);
    const enriched = hasMediaLanguages(c) ? top : await enrichWithImages(top, language, "tv", undefined, markIncomplete);
    return mediaJson(c, { ...result.data, results: [...enriched, ...rest] }, "tv", markIncomplete);
  }
  return mediaJson(c, result.data, "tv", markIncomplete);
});

tmdbApp.get("/trending/all", async (c) => {
  const language = metadataLanguage(c, "en");
  const timeWindow: "day" | "week" =
    (c.req.query("timeWindow") as "day" | "week") || "day";
  const result = await tmdb.GET(`/3/trending/all/${timeWindow}`, {
    params: {
      query: {
        language,
      },
      path: {
        time_window: timeWindow,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data);
});

tmdbApp.get("/trending/movie", async (c) => {
  const language = metadataLanguage(c, "en");
  const timeWindow: "day" | "week" =
    (c.req.query("timeWindow") as "day" | "week") || "day";
  const page = Number.parseInt(c.req.query("page") || "1");
  const result = await tmdb.GET(`/3/trending/movie/${timeWindow}`, {
    params: {
      query: {
        language,
        page,
      },
      path: {
        time_window: timeWindow,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  if (page === 1 && result.data?.results?.length) {
    const results = result.data.results as Record<string, unknown>[];
    const top = results.slice(0, 20);
    const rest = results.slice(20);
    const enriched = hasMediaLanguages(c) ? top : await enrichWithImages(top, language, "movie");
    return mediaJson(c, { ...result.data, results: [...enriched, ...rest] }, "movie");
  }
  return mediaJson(c, result.data, "movie");
});

tmdbApp.get("/trending/tv", async (c) => {
  const language = metadataLanguage(c, "en");
  const timeWindow: "day" | "week" =
    (c.req.query("timeWindow") as "day" | "week") || "day";
  const page = Number.parseInt(c.req.query("page") || "1");
  const result = await tmdb.GET(`/3/trending/tv/${timeWindow}`, {
    params: {
      query: {
        language,
        page,
      },
      path: {
        time_window: timeWindow,
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }

  if (page === 1 && result.data?.results?.length) {
    const results = result.data.results as Record<string, unknown>[];
    const top = results.slice(0, 20);
    const rest = results.slice(20);
    const enriched = hasMediaLanguages(c) ? top : await enrichWithImages(top, language, "tv");
    return mediaJson(c, { ...result.data, results: [...enriched, ...rest] }, "tv");
  }
  return mediaJson(c, result.data, "tv");
});

tmdbApp.get("/discover/movie", async (c) => {
  return proxyTmdbDiscover(c, "/3/discover/movie");
});

tmdbApp.get("/discover/tv", async (c) => {
  return proxyTmdbDiscover(c, "/3/discover/tv");
});

tmdbApp.get("/person/details", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/person/${Number(id)}`, {
    params: {
      query: {
        language,
      },
      path: {
        person_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return c.json(result.data);
});

tmdbApp.get("/person/movie_credits", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/person/${Number(id)}/movie_credits`, {
    params: {
      query: {
        language,
      },
      path: {
        person_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data, "movie");
});

tmdbApp.get("/person/tv_credits", async (c) => {
  const id = c.req.query("id") || "";
  const language = metadataLanguage(c, "en");
  const result = await tmdb.GET(`/3/person/${Number(id)}/tv_credits`, {
    params: {
      query: {
        language,
      },
      path: {
        person_id: Number(id),
      },
    },
  });
  if (result.response.status !== 200) {
    return c.json({ error: result.error }, 500);
  }
  return mediaJson(c, result.data, "tv");
});

tmdbApp.get("/image/*", async (c) => {
  const url = new URL(c.req.url);
  const match = url.pathname.match(/\/image\/(.+)/);
  const path = match?.[1];

  if (!path) {
    return c.json({ error: "Image path is required" }, 400);
  }

  if (
    path.includes("..") ||
    path.startsWith("//") ||
    /^\s*https?:/i.test(path)
  ) {
    return c.json({ error: "Invalid image path" }, 400);
  }

  // Proxy via Worker (origin may be reachable where image.tmdb.org is not).
  const imageUrl = new URL(path, "https://image.tmdb.org/t/p/").href;
  const onCf =
    (globalThis as { caches?: { default?: unknown } }).caches?.default !==
    undefined;
  const upstream = await fetch(
    imageUrl,
    onCf
      ? ({
          cf: { cacheEverything: true, cacheTtl: 31_536_000 },
        } as RequestInit)
      : undefined
  );
  if (!upstream.ok) {
    return c.json({ error: "Failed to fetch image" }, 502);
  }

  const headers = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) {
    headers.set("Content-Type", ct);
  }
  headers.set("Cache-Control", TMDB_IMAGE_CACHE_CONTROL);

  return new Response(upstream.body, { status: upstream.status, headers });
});

export default tmdbApp;
