import { publishBlock } from "../../../src/blocks/publish.js";
import items from "./douban-personal-variety-tv-data.json" with {
	type: "json",
};

// https://www.douban.com/doulist/138337648/
// The public pages expose more entries than the mobile API. Pin reviewed
// TMDB series in source order, taking the first occurrence across seasons.
if (new Set(items.map((item) => item.tmdbId)).size !== items.length) {
	throw new Error("The Douban list contains duplicate TMDB series");
}

await publishBlock({
	submissionId: "50c141f94c00",
	blockId: "community-douban-personal-variety-tv",
	mediaType: "tv",
	language: "zh-CN",
	useTmdbTitle: true,
	fetchItems: async () => items,
});
