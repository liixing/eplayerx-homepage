import { publishBlock } from "../../../src/blocks/publish.js";
import { fetchSubmitterToken } from "../lib/tmdb-discover.js";
import { fetchNatureDocumentaries } from "../lib/tmdb-nature.js";

const submissionId = "2e2b8dc86a05";
const token = await fetchSubmitterToken(submissionId);

await publishBlock({
	submissionId,
	tmdbToken: token,
	blockId: "community-tmdb-popular-nature-documentaries",
	mediaType: "tv",
	language: "zh-CN",
	useTmdbTitle: true,
	fetchItems: () => fetchNatureDocumentaries(token),
});
