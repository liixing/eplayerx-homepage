/** TMDB's worldwide weekly charts with English titles and descriptions. */
import assert from "node:assert/strict";
import { publishBlock } from "../../../src/blocks/publish.js";
import { createTmdbFetch } from "../../../src/tmdb/client.js";
import { fetchSubmitterToken } from "../lib/tmdb-discover.js";

const blocks = [
	{
		submissionId: "110c39e911e3",
		blockId: "community-tmdb-trending-tv-week-en",
		mediaType: "tv",
	},
	{
		submissionId: "3720c976d82e",
		blockId: "community-tmdb-trending-movies-week-en",
		mediaType: "movie",
	},
] as const;

for (const block of blocks) {
	try {
		const token = await fetchSubmitterToken(block.submissionId);
		const fetchTmdb = createTmdbFetch(token, process.env.TMDB_API_TOKEN);
		await publishBlock({
			...block,
			tmdbToken: token,
			language: "en-US",
			useTmdbTitle: true,
			fetchItems: async () => {
				const res = await fetchTmdb(
					`https://api.themoviedb.org/3/trending/${block.mediaType}/week?language=en-US&page=1`,
				);
				if (!res.ok) throw new Error(`TMDB trending error: ${res.status}`);
				const { results } = (await res.json()) as {
					results: { id: number; title?: string; name?: string }[];
				};
				return results.map((row) => {
					const title = block.mediaType === "movie" ? row.title : row.name;
					assert(title && Number.isInteger(row.id) && row.id > 0);
					return { title, tmdbId: row.id };
				});
			},
		});
	} catch (error) {
		console.error(block.blockId, error);
		process.exitCode = 1;
	}
}
