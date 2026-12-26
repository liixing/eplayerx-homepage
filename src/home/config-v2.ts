/// <reference types="@cloudflare/workers-types" />
/**
 * Default homepage V2. Old clients keep using `/home/config` (version 1);
 * new clients should fetch `/home/config/v2`.
 *
 * Edit `createV2BlockTemplates` to change the new home layout. The decades
 * collection is resolved from D1 and dropped when the binding or row is missing.
 */

import type { Context } from "hono";
import { defaultCache, putCached, reportCache, runInBackground } from "../edge-cache.js";
import { getCommunityBlocksByIds } from "../blocks/storage.js";
import {
	COLLECTION_PRESET,
	type CollectionBlock,
	type TmdbListRoute,
} from "../blocks/types.js";

type Locale = "en" | "zh" | "zh-Hant" | "ja" | "es" | "fr" | "de" | "ar" | "vi";

type HomeTitleKey =
	| "home.tmdb_popular_tv_shows"
	| "home.tmdb_popular_movies"
	| "home.popular_tv_shows"
	| "home.popular_movies"
	| "home.tmdb_discover_genres"
	| "home.classic_decades"
	| "home.tmdb_discover_networks"
	| "home.tmdb_discover_languages"
	| "home.tmdb_on_the_air_tv_shows"
	| "home.popular_domestic_anime"
	| "home.bangumi_popular_anime"
	| "home.popular_korean_tv_shows"
	| "home.popular_japanese_tv_shows"
	| "home.popular_spanish_tv_shows"
	| "home.popular_taiwanese_tv_shows"
	| "home.popular_variety_shows"
	| "home.tmdb_top_rated_movies"
	| "home.tmdb_top_rated_tv_shows";

type SourceQueryValue = string | number | boolean;

interface HomePagination {
	pageParam: string;
	startPage: number;
}

interface HomeBlockSource {
	id?: string;
	path?: string;
	query?: Record<string, SourceQueryValue>;
	itemEnvelope?: "data" | "results" | "array";
	pagination?: HomePagination;
}

export interface HomeConfigV2MediaBlock {
	id: string;
	title?: string;
	mediaType?: "movie" | "tv";
	preset: string;
	showRank?: boolean;
	showOverview?: boolean;
	source?: HomeBlockSource;
	metadata?: {
		isAnime?: boolean;
	};
	route?: TmdbListRoute;
}

export type HomeConfigV2Block = HomeConfigV2MediaBlock | CollectionBlock;

type TmdbListRouteParams = TmdbListRoute["params"];

type HomeBlockTemplate = Omit<HomeConfigV2MediaBlock, "title"> & {
	titleKey?: HomeTitleKey;
};

type DecadesCollectionSlot = { type: "decades-collection" };

type V2Section = HomeBlockTemplate | DecadesCollectionSlot;

export interface HomeConfigV2Options {
	apiBaseUrl: string;
	imageBaseUrl: string;
	language: string;
	timezone: string;
	db?: D1Database;
	context?: Context;
}

export interface HomeConfigV2 {
	version: number;
	apiBaseUrl: string;
	imageBaseUrl: string;
	carouselSourceId: string;
	blocks: HomeConfigV2Block[];
}

export const HOME_CONFIG_V2_VERSION = 2;

const TITLE_TRANSLATIONS: Record<HomeTitleKey, Record<Locale, string>> = {
	"home.tmdb_popular_tv_shows": {
		en: "Today's Popular TV Shows",
		zh: "今日热门电视剧",
		"zh-Hant": "今日熱門電視劇",
		ja: "今日の人気テレビ番組",
		es: "Series de TV Populares de Hoy",
		fr: "Séries TV populaires du jour",
		de: "Beliebte TV-Serien von heute",
		ar: "مسلسلات شائعة",
		vi: "Phim truyền hình nổi bật hôm nay",
	},
	"home.tmdb_popular_movies": {
		en: "Today's Popular Movies",
		zh: "今日热门电影",
		"zh-Hant": "今日熱門電影",
		ja: "今日の人気映画",
		es: "Películas Populares de Hoy",
		fr: "Films populaires du jour",
		de: "Beliebte Filme von heute",
		ar: "أفلام شائعة",
		vi: "Phim điện ảnh nổi bật hôm nay",
	},
	"home.popular_tv_shows": {
		en: "Popular Domestic Dramas",
		zh: "热门国产电视剧",
		"zh-Hant": "熱門國產電視劇",
		ja: "人気の中国ドラマ",
		es: "Dramas Chinos Populares",
		fr: "Drames chinois populaires",
		de: "Beliebte chinesische Dramen",
		ar: "دراما صينية شائعة",
		vi: "Phim truyền hình Trung Quốc nổi bật",
	},
	"home.popular_movies": {
		en: "Trending Movies",
		zh: "实时热门电影",
		"zh-Hant": "實時熱門電影",
		ja: "リアルタイム人気映画",
		es: "Películas en Tendencia",
		fr: "Films tendance",
		de: "Trendfilme",
		ar: "أفلام رائجة",
		vi: "Phim điện ảnh thịnh hành",
	},
	"home.tmdb_discover_genres": {
		en: "Browse By Category",
		zh: "按分类浏览",
		"zh-Hant": "按分類瀏覽",
		ja: "カテゴリで探す",
		es: "Explorar por Categoría",
		fr: "Parcourir par catégorie",
		de: "Nach Kategorie stöbern",
		ar: "تصفح حسب الفئة",
		vi: "Khám phá theo thể loại",
	},
	"home.classic_decades": {
		en: "Classic Decades",
		zh: "年代经典",
		"zh-Hant": "年代經典",
		ja: "年代別クラシック",
		es: "Clásicos por Década",
		fr: "Classiques par décennie",
		de: "Klassiker nach Jahrzehnt",
		ar: "كلاسيكيات العقود",
		vi: "Phim kinh điển theo thập niên",
	},
	"home.tmdb_discover_networks": {
		en: "Browse By Network",
		zh: "按平台浏览",
		"zh-Hant": "按平台瀏覽",
		ja: "配信サービスで探す",
		es: "Explorar por Plataforma",
		fr: "Parcourir par plateforme",
		de: "Nach Plattform stöbern",
		ar: "حسب الشبكة",
		vi: "Khám phá theo nền tảng",
	},
	"home.tmdb_discover_languages": {
		en: "Browse By Language",
		zh: "按语言浏览",
		"zh-Hant": "按語言瀏覽",
		ja: "言語で探す",
		es: "Explorar por Idioma",
		fr: "Parcourir par langue",
		de: "Nach Sprache stöbern",
		ar: "حسب اللغة",
		vi: "Khám phá theo ngôn ngữ",
	},
	"home.tmdb_on_the_air_tv_shows": {
		en: "On The Air TV Shows",
		zh: "正在热播",
		"zh-Hant": "正在熱播",
		ja: "放送中",
		es: "En Emisión",
		fr: "En cours de diffusion",
		de: "Aktuell im TV",
		ar: "يعرض الآن",
		vi: "Phim truyền hình đang phát sóng",
	},
	"home.popular_domestic_anime": {
		en: "Popular Domestic Anime",
		zh: "热门国产动漫",
		"zh-Hant": "熱門國產動漫",
		ja: "人気の国内アニメ",
		es: "Anime Doméstico Popular",
		fr: "Anime chinois populaire",
		de: "Beliebtes chinesisches Anime",
		ar: "أنمي محلي",
		vi: "Hoạt hình Trung Quốc nổi bật",
	},
	"home.bangumi_popular_anime": {
		en: "Today's Popular Bangumi",
		zh: "今日热门番剧",
		"zh-Hant": "今日熱門番劇",
		ja: "今日の人気番組",
		es: "Bangumi Populares de Hoy",
		fr: "Bangumi populaires du jour",
		de: "Beliebte Bangumi von heute",
		ar: "بانغومي شائع",
		vi: "Anime nổi bật hôm nay",
	},
	"home.popular_korean_tv_shows": {
		en: "Popular Korean Dramas",
		zh: "热门韩国电视剧",
		"zh-Hant": "熱門韓國電視劇",
		ja: "人気の韓国ドラマ",
		es: "Dramas Coreanos Populares",
		fr: "Drames coréens populaires",
		de: "Beliebte koreanische Dramen",
		ar: "دراما كورية شائعة",
		vi: "Phim truyền hình Hàn Quốc nổi bật",
	},
	"home.popular_japanese_tv_shows": {
		en: "Popular Japanese Dramas",
		zh: "热门日本电视剧",
		"zh-Hant": "熱門日本電視劇",
		ja: "人気の日本ドラマ",
		es: "Dramas Japoneses Populares",
		fr: "Drames japonais populaires",
		de: "Beliebte japanische Dramen",
		ar: "دراما يابانية شائعة",
		vi: "Phim truyền hình Nhật Bản nổi bật",
	},
	"home.popular_spanish_tv_shows": {
		en: "Popular Spanish-Language Series",
		zh: "热门西语剧集",
		"zh-Hant": "熱門西語劇集",
		ja: "人気のスペイン語シリーズ",
		es: "Series en Español Populares",
		fr: "Séries hispanophones populaires",
		de: "Beliebte spanischsprachige Serien",
		ar: "مسلسلات إسبانية شائعة",
		vi: "Phim truyền hình tiếng Tây Ban Nha nổi bật",
	},
	"home.popular_taiwanese_tv_shows": {
		en: "Popular Taiwanese Dramas",
		zh: "热门台湾电视剧",
		"zh-Hant": "熱門台灣電視劇",
		ja: "人気の台湾ドラマ",
		es: "Dramas Taiwaneses Populares",
		fr: "Drames taïwanais populaires",
		de: "Beliebte taiwanesische Dramen",
		ar: "دراما تايوانية شائعة",
		vi: "Phim truyền hình Đài Loan nổi bật",
	},
	"home.popular_variety_shows": {
		en: "Today's Popular Variety Shows",
		zh: "实时热门综艺",
		"zh-Hant": "實時熱門綜藝",
		ja: "今日の人気バラエティ",
		es: "Programas de Variedades Populares de Hoy",
		fr: "Émissions de divertissement populaires",
		de: "Beliebte Unterhaltungsshows",
		ar: "برامج منوعة",
		vi: "Chương trình giải trí thịnh hành",
	},
	"home.tmdb_top_rated_movies": {
		en: "Top Rated Movies",
		zh: "高分电影",
		"zh-Hant": "高分電影",
		ja: "高評価映画",
		es: "Películas Mejor Valoradas",
		fr: "Films les mieux notés",
		de: "Bestbewertete Filme",
		ar: "الأعلى تقييماً",
		vi: "Phim điện ảnh được đánh giá cao",
	},
	"home.tmdb_top_rated_tv_shows": {
		en: "Top Rated TV Shows",
		zh: "高分电视剧",
		"zh-Hant": "高分電視劇",
		ja: "高評価テレビ番組",
		es: "Series Mejor Valoradas",
		fr: "Séries les mieux notées",
		de: "Bestbewertete Serien",
		ar: "المسلسلات الأعلى تقييماً",
		vi: "Phim truyền hình được đánh giá cao",
	},
};

const TMDB_LIST_ROUTE_PARAMS: Partial<Record<string, TmdbListRouteParams>> = {
	"tmdb-popular-tv-shows": {
		category: "trending",
		type: "tv",
	},
	"tmdb-popular-movies": {
		category: "trending",
		type: "movie",
	},
};

/** Decades collection. Child charts are TMDB; only the section title is localized. */
const DECADES_COLLECTION_ID = "col-9e37cdc1f13d";

function resolveLocale(language: string): Locale {
	const normalized = language.toLowerCase();
	if (
		normalized.startsWith("zh-hant") ||
		normalized.includes("tw") ||
		normalized.includes("hk")
	) {
		return "zh-Hant";
	}
	if (normalized.startsWith("zh")) return "zh";
	if (normalized.startsWith("ja")) return "ja";
	if (normalized.startsWith("es")) return "es";
	if (normalized.startsWith("fr")) return "fr";
	if (normalized.startsWith("de")) return "de";
	if (normalized.startsWith("ar")) return "ar";
	if (normalized.startsWith("vi")) return "vi";
	return "en";
}

function isChineseLocale(language: string): boolean {
	const locale = resolveLocale(language);
	return locale === "zh" || locale === "zh-Hant";
}

function resolveTitle(titleKey: HomeTitleKey, language: string): string {
	return TITLE_TRANSLATIONS[titleKey][resolveLocale(language)];
}

function createTmdbListRoute(
	title: string,
	params: TmdbListRouteParams,
): TmdbListRoute {
	return {
		type: "tmdb-list",
		title,
		params,
	};
}

function isDecadesCollectionSlot(
	section: V2Section,
): section is DecadesCollectionSlot {
	return "type" in section && section.type === "decades-collection";
}

function createV2BlockTemplates(language: string, timezone: string): V2Section[] {
	const chineseOnly = isChineseLocale(language);
	const doubanHeadBlocks: V2Section[] = chineseOnly
		? [
				{
					id: "douban-popular-tv-shows",
					mediaType: "tv",
					titleKey: "home.popular_tv_shows",
					preset: "poster-list",
					source: {
						path: "/crawler/popular/douban/tv",
						query: {
							language,
						},
						itemEnvelope: "data",
					},
				},
				{
					id: "douban-popular-movies",
					mediaType: "movie",
					titleKey: "home.popular_movies",
					preset: "poster-list",
					source: {
						path: "/crawler/popular/douban/movies",
						itemEnvelope: "data",
					},
				},
			]
		: [];
	const chineseAnimeBlocks: V2Section[] = chineseOnly
		? [
				{
					id: "douban-popular-anime",
					mediaType: "tv",
					titleKey: "home.popular_domestic_anime",
					preset: "poster-list",
					source: {
						path: "/crawler/popular/douban/animation",
						query: {
							language,
						},
						itemEnvelope: "data",
					},
					metadata: { isAnime: true },
				},
				{
					id: "bangumi-popular-anime",
					mediaType: "tv",
					titleKey: "home.bangumi_popular_anime",
					preset: "poster-list",
					source: {
						path: "/crawler/popular/bangumi/animation",
						query: {
							language,
						},
						itemEnvelope: "data",
					},
					metadata: { isAnime: true },
				},
			]
		: [];
	const doubanTailBlocks: V2Section[] = chineseOnly
		? [
				{
					id: "douban-popular-variety-shows",
					mediaType: "tv",
					titleKey: "home.popular_variety_shows",
					preset: "poster-list",
					source: {
						path: "/crawler/popular/douban/hot-variety-shows",
						itemEnvelope: "data",
					},
				},
			]
		: [];

	return [
		{
			id: "tmdb-popular-tv-shows",
			mediaType: "tv",
			titleKey: "home.tmdb_popular_tv_shows",
			preset: "poster-list",
			source: {
				path: "/tmdb/trending/tv",
				query: {
					language,
					page: 1,
					limit: 20,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
		{
			id: "tmdb-popular-movies",
			mediaType: "movie",
			titleKey: "home.tmdb_popular_movies",
			preset: "poster-list",
			source: {
				path: "/tmdb/trending/movie",
				query: {
					language,
					page: 1,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
		...doubanHeadBlocks,
		{
			id: "tmdb-discover-genres",
			titleKey: "home.tmdb_discover_genres",
			preset: "genres-list",
			source: {
				path: "/crawler/discover/genres",
				query: {
					language,
				},
				itemEnvelope: "data",
			},
		},
		{ type: "decades-collection" },
		{
			id: "tmdb-discover-networks",
			titleKey: "home.tmdb_discover_networks",
			preset: "networks-list",
			source: {
				path: "/crawler/discover/tv-by-network",
				itemEnvelope: "data",
			},
		},
		{
			id: "tmdb-discover-tv-by-language",
			titleKey: "home.tmdb_discover_languages",
			preset: "languages-list",
			source: {
				path: "/crawler/discover/tv-by-language/v2",
				query: {
					language,
				},
				itemEnvelope: "data",
			},
		},
		{
			id: "tmdb-on-the-air-tv-shows",
			mediaType: "tv",
			titleKey: "home.tmdb_on_the_air_tv_shows",
			preset: "hero-list",
			source: {
				path: "/tmdb/tv/on_the_air",
				query: {
					language,
					timezone,
				},
				itemEnvelope: "results",
			},
		},
		...chineseAnimeBlocks,
		...doubanTailBlocks,
		{
			id: "tmdb-popular-korean-tv-shows",
			mediaType: "tv",
			titleKey: "home.popular_korean_tv_shows",
			preset: "poster-list",
			source: {
				path: "/tmdb/discover/tv",
				query: {
					with_original_language: "ko",
					with_genres: 18,
					without_genres: "16,10762,10764",
					"first_air_date.gte": "2018-01-01",
					"vote_count.gte": 15,
					sort_by: "popularity.desc",
					language,
					page: 1,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
		{
			id: "tmdb-popular-japanese-tv-shows",
			mediaType: "tv",
			titleKey: "home.popular_japanese_tv_shows",
			preset: "poster-list",
			source: {
				path: "/tmdb/discover/tv",
				query: {
					with_original_language: "ja",
					with_genres: 18,
					without_genres: "16,10762",
					without_keywords: "317204",
					"first_air_date.gte": "2018-01-01",
					"vote_count.gte": 15,
					sort_by: "popularity.desc",
					language,
					page: 1,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
		{
			id: "tmdb-popular-spanish-tv-shows",
			mediaType: "tv",
			titleKey: "home.popular_spanish_tv_shows",
			preset: "poster-list",
			source: {
				path: "/tmdb/discover/tv",
				query: {
					with_original_language: "es",
					with_genres: 18,
					without_genres: "16,10762,10764",
					"first_air_date.gte": "2018-01-01",
					"vote_count.gte": 20,
					sort_by: "popularity.desc",
					language,
					page: 1,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
		{
			id: "tmdb-popular-taiwanese-tv-shows",
			mediaType: "tv",
			titleKey: "home.popular_taiwanese_tv_shows",
			preset: "poster-list",
			source: {
				path: "/tmdb/discover/tv",
				query: {
					with_original_language: "zh",
					with_origin_country: "TW",
					sort_by: "popularity.desc",
					"first_air_date.gte": "2021-01-01",
					"vote_count.gte": 5,
					language,
					page: 1,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
		{
			id: "tmdb-top-rated-movies",
			titleKey: "home.tmdb_top_rated_movies",
			mediaType: "movie",
			preset: "poster-list",
			source: {
				path: "/tmdb/movie/top_rated",
				query: {
					language,
					page: 1,
					limit: 20,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
		{
			id: "tmdb-top-rated-tv-shows",
			titleKey: "home.tmdb_top_rated_tv_shows",
			mediaType: "tv",
			preset: "poster-list",
			source: {
				path: "/tmdb/tv/top_rated",
				query: {
					language,
					page: 1,
					limit: 20,
				},
				itemEnvelope: "results",
				pagination: {
					pageParam: "page",
					startPage: 1,
				},
			},
		},
	];
}

function resolveMediaBlock(
	block: HomeBlockTemplate,
	language: string,
): HomeConfigV2MediaBlock {
	const { titleKey, ...rest } = block;
	if (!titleKey) return rest;
	const title = resolveTitle(titleKey, language);
	const routeParams = TMDB_LIST_ROUTE_PARAMS[rest.id];

	return {
		...rest,
		title,
		...(routeParams ? { route: createTmdbListRoute(title, routeParams) } : {}),
	};
}

function parseDecadesCollection(
	blockId: string,
	blockJson: string,
	language: string,
): CollectionBlock | null {
	try {
		const parsed = JSON.parse(blockJson) as CollectionBlock;
		if (parsed.preset !== COLLECTION_PRESET) return null;
		if (!Array.isArray(parsed.children) || parsed.children.length < 2) {
			return null;
		}
		return {
			...parsed,
			id: parsed.id || blockId,
			title: resolveTitle("home.classic_decades", language),
			style: "image-landscape",
		};
	} catch {
		return null;
	}
}

async function resolveDecadesCollection(
	db: D1Database | undefined,
	language: string,
	c?: Context,
): Promise<CollectionBlock | null> {
	if (!db) return null;

	// Share only the validated D1 JSON. Localize a fresh copy for each request.
	const started = Date.now();
	const cache = defaultCache();
	const key = c && cache ? new Request(new URL(
		`/home/config/v2?_decades=${DECADES_COLLECTION_ID}`, c.req.url,
	)) : undefined;
	if (cache && key && c) {
		try {
			const hit = await cache.match(key);
			const block = hit && parseDecadesCollection(DECADES_COLLECTION_ID, await hit.text(), language);
			if (block) {
				reportCache(c, "HIT", started);
				return block;
			}
		} catch {
			// A cache failure must not hide the collection.
		}
	}

	try {
		const rows = await getCommunityBlocksByIds(db, [DECADES_COLLECTION_ID]);
		const row = rows.get(DECADES_COLLECTION_ID);
		if (!row) return null;
		const block = parseDecadesCollection(DECADES_COLLECTION_ID, row.block_json, language);
		if (block && cache && key && c) {
			const response = new Response(row.block_json, {
				headers: { "Cache-Control": "public, max-age=60" },
			});
			const write = putCached(cache, key, response);
			if (!runInBackground(c, write)) await write;
		}
		return block;
	} catch {
		return null;
	} finally {
		if (c) reportCache(c, key ? "MISS" : "BYPASS", started);
	}
}

export async function createHomeConfigV2(
	options: HomeConfigV2Options,
): Promise<HomeConfigV2> {
	const decades = await resolveDecadesCollection(options.db, options.language, options.context);
	const blocks: HomeConfigV2Block[] = [];

	for (const section of createV2BlockTemplates(
		options.language,
		options.timezone,
	)) {
		if (isDecadesCollectionSlot(section)) {
			if (decades) blocks.push(decades);
			continue;
		}
		blocks.push(resolveMediaBlock(section, options.language));
	}

	return {
		version: HOME_CONFIG_V2_VERSION,
		apiBaseUrl: options.apiBaseUrl,
		imageBaseUrl: options.imageBaseUrl,
		carouselSourceId: "tmdb-popular-tv-shows",
		blocks,
	};
}
