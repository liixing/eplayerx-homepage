/**
 * Douban scraper - fetch hot content via API
 */

import { fetchGuduoDaily } from "./guduo.js";

export interface DoubanItem {
  title: string;
}

const DOUBAN_RECENT_HOT_MOVIE =
  "https://m.douban.com/rexxar/api/v2/subject/recent_hot/movie";
const DOUBAN_RECENT_HOT_TV =
  "https://m.douban.com/rexxar/api/v2/subject/recent_hot/tv";
const DOUBAN_SUBJECT_COLLECTION =
  "https://m.douban.com/rexxar/api/v2/subject_collection";
const DOUBAN_SEARCH_SUBJECTS = "https://movie.douban.com/j/search_subjects";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1",
  Accept: "application/json",
};

interface RecentHotListResponse {
  items?: Array<{
    title: string;
  }>;
}

interface SearchSubjectsResponse {
  subjects?: Array<{
    title: string;
  }>;
}

interface SubjectCollectionResponse {
  subject_collection_items?: Array<{
    title: string;
  }>;
  items?: Array<{
    title: string;
  }>;
}

async function fetchDoubanRecentHot(options: {
  kind: "movie" | "tv";
  query: Record<string, string>;
}): Promise<DoubanItem[]> {
  const base =
    options.kind === "movie" ? DOUBAN_RECENT_HOT_MOVIE : DOUBAN_RECENT_HOT_TV;
  try {
    const params = new URLSearchParams({
      start: "0",
      limit: "20",
      ...options.query,
    });
    const url = `${base}?${params.toString()}`;
    const response = await fetch(url, {
      headers: {
        ...HEADERS,
        Referer: "https://m.douban.com/",
      },
    });

    if (!response.ok) {
      console.error(
        `Douban recent_hot/${options.kind} error: ${response.status}`
      );
      return [];
    }

    const data = (await response.json()) as RecentHotListResponse;
    const items = data.items || [];

    return items.map((item) => ({
      title: item.title.split(" ")[0],
    }));
  } catch (error) {
    console.error(`Error fetching Douban recent_hot/${options.kind}:`, error);
    return [];
  }
}

async function fetchDoubanSubjectCollection(
  collectionId: string
): Promise<DoubanItem[]> {
  try {
    const params = new URLSearchParams({
      start: "0",
      count: "20",
    });
    const url = `${DOUBAN_SUBJECT_COLLECTION}/${collectionId}/items?${params.toString()}`;
    const response = await fetch(url, {
      headers: {
        ...HEADERS,
        Referer: "https://m.douban.com/",
      },
    });

    if (!response.ok) {
      console.error(
        `Douban subject_collection/${collectionId} error: ${response.status}`
      );
      return [];
    }

    const data = (await response.json()) as SubjectCollectionResponse;
    const items = data.subject_collection_items || data.items || [];

    return items.map((item) => ({
      title: item.title.split(" ")[0],
    }));
  } catch (error) {
    console.error(`Error fetching Douban subject_collection/${collectionId}:`, error);
    return [];
  }
}

async function fetchDoubanSearchSubjects(
  query: Record<string, string>
): Promise<DoubanItem[]> {
  try {
    const params = new URLSearchParams({
      type: "tv",
      sort: "recommend",
      page_limit: "20",
      page_start: "0",
      ...query,
    });
    const url = `${DOUBAN_SEARCH_SUBJECTS}?${params.toString()}`;
    const response = await fetch(url, {
      headers: {
        ...HEADERS,
        Referer: "https://movie.douban.com/tv/",
      },
    });

    if (!response.ok) {
      console.error(`Douban search_subjects error: ${response.status}`);
      return [];
    }

    const data = (await response.json()) as SearchSubjectsResponse;
    const subjects = data.subjects || [];

    return subjects.map((subject) => ({
      title: subject.title.split(" ")[0],
    }));
  } catch (error) {
    console.error("Error fetching Douban search_subjects:", error);
    return [];
  }
}

async function fetchDoubanCollectionWithFallback(options: {
  collectionId: string;
  fallbackTag: string;
}): Promise<DoubanItem[]> {
  const items = await fetchDoubanSubjectCollection(options.collectionId);
  if (items.length > 0) {
    return items;
  }
  return fetchDoubanSearchSubjects({ tag: options.fallbackTag });
}

/**
 * Hot movies: m.douban rexxar recent_hot (热门 + 华语).
 */
export async function fetchDoubanHotMovies(): Promise<DoubanItem[]> {
  return fetchDoubanRecentHot({
    kind: "movie",
    query: { category: "热门", type: "华语" },
  });
}

/**
 * Domestic TV dramas: m.douban rexxar subject_collection tv_domestic.
 */
export async function fetchDoubanHotTVSeries(): Promise<DoubanItem[]> {
  return fetchDoubanCollectionWithFallback({
    collectionId: "tv_domestic",
    fallbackTag: "国产剧",
  });
}

/**
 * Korean TV dramas: m.douban rexxar subject_collection tv_korean.
 */
export async function fetchDoubanKoreanTVSeries(): Promise<DoubanItem[]> {
  return fetchDoubanSubjectCollection("tv_korean");
}

/**
 * Japanese TV dramas: m.douban rexxar subject_collection tv_japanese.
 */
export async function fetchDoubanJapaneseTVSeries(): Promise<DoubanItem[]> {
  return fetchDoubanSubjectCollection("tv_japanese");
}

/** Hot animation from Guduo's daily anime chart. */
export async function fetchDoubanHotAnimation(): Promise<DoubanItem[]> {
  try {
    return await fetchGuduoDaily("ALL_ANIME");
  } catch (error) {
    console.error("Error fetching Guduo animation billboard:", error);
    return [];
  }
}

/**
 * Hot variety (国内综艺): m.douban rexxar recent_hot (category=show, type=show_domestic).
 */
export async function fetchDoubanHotVarietyShows(): Promise<DoubanItem[]> {
  return fetchDoubanRecentHot({
    kind: "tv",
    query: { category: "show", type: "show_domestic" },
  });
}
