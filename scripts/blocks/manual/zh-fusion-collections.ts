// 全球电影系列合集 (col-dcb913b05ac8). Manual refresh only.
// bun run scripts/blocks/manual/zh-fusion-collections.ts [blockId]
import { publishBlock } from "../../../src/blocks/publish.js";
import { franchises } from "../lib/zh-fusion-collections.js";

const target = process.argv[2];
const limit = process.env.LIMIT ? Number(process.env.LIMIT) : undefined;
const selected = target
	? franchises.filter((entry) => entry.blockId === target)
	: franchises.slice(0, limit);
if (!selected.length) throw new Error("No matching franchise");

for (const { blockId, title, movieIds, poster } of selected) {
	await publishBlock({
		submissionId: "7cd4b35f311e",
		blockId,
		mediaType: "movie",
		language: "zh-CN",
		useTmdbTitle: true,
		fetchItems: async () =>
			movieIds.map((tmdbId) => ({ title, tmdbId, fallbackPosterPath: poster })),
	});
}
