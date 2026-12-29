/** English-language Discover feeds, preserving the submitted first-page order. */
import { publishBlock } from "../../../src/blocks/publish.js";
import type { MediaType } from "../../../src/blocks/types.js";
import {
	type DiscoverFilter,
	fetchSubmitterToken,
	fetchTmdbDiscoverItems,
} from "../lib/tmdb-discover.js";

const shows = {
	sortBy: "first_air_date.desc",
	withoutGenres: "10763,10764,10767",
};

const blocks: {
	submissionId: string;
	blockId: string;
	mediaType: MediaType;
	filter: DiscoverFilter;
}[] = [
	{
		submissionId: "63957f29286e",
		blockId: "community-tmdb-new-shows-en",
		mediaType: "tv",
		filter: { ...shows, voteCountGte: 10 },
	},
	{
		submissionId: "6988e001b9ed",
		blockId: "community-tmdb-latest-shows-en",
		mediaType: "tv",
		filter: { ...shows, voteCountGte: 100 },
	},
	{
		submissionId: "08fb877e2100",
		blockId: "community-tmdb-featured-movies-en",
		mediaType: "movie",
		filter: { voteAverageGte: 7.5, voteCountGte: 2000 },
	},
	{
		submissionId: "69d46d414587",
		blockId: "community-tmdb-movie-trends-en",
		mediaType: "movie",
		filter: {},
	},
	{
		submissionId: "f90048b546ee",
		blockId: "community-tmdb-latest-movies-en",
		mediaType: "movie",
		filter: { sortBy: "primary_release_date.desc", voteCountGte: 50 },
	},
];

for (const { filter, ...block } of blocks) {
	try {
		const token = await fetchSubmitterToken(block.submissionId);
		await publishBlock({
			...block,
			tmdbToken: token,
			language: "en-US",
			useTmdbTitle: true,
			fetchItems: () =>
				fetchTmdbDiscoverItems(
					token,
					block.mediaType,
					{ ...filter, withOriginalLanguage: "en" },
					"en-US",
				),
		});
	} catch (error) {
		console.error(block.blockId, error);
		process.exitCode = 1;
	}
}
