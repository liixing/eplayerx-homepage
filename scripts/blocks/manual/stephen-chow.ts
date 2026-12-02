import { publishBlock } from "../../../src/blocks/publish.js";

const SOURCE =
	"https://raw.githubusercontent.com/chenluo666/EplayerX_Blocks/main/%E5%91%A8%E6%98%9F%E9%A9%B0.json";

const KNOWN_IDS: Record<string, number> = {
	阴阳界: 390998,
	龙的传人: 56118,
	喜剧之王: 53168,
	功夫: 9470,
};

await publishBlock({
	submissionId: "aa4d6e98e859",
	blockId: "community-stephen-chow",
	mediaType: "movie",
	language: "zh-CN",
	fetchItems: async () => {
		const res = await fetch(SOURCE);
		if (!res.ok) throw new Error(`Stephen Chow list: HTTP ${res.status}`);
		const rows: unknown = await res.json();
		if (
			!Array.isArray(rows) ||
			!rows.every(
				(row) =>
					typeof row?.title === "string" &&
					row.title.trim() &&
					Number.isSafeInteger(row.tmdb_id) &&
					row.tmdb_id > 0,
			)
		) {
			throw new Error("Invalid Stephen Chow list");
		}
		return rows.map(({ title, tmdb_id }) => ({
			title,
			tmdbId: Object.hasOwn(KNOWN_IDS, title) ? KNOWN_IDS[title] : tmdb_id,
		}));
	},
});
