/**
 * Register hidden blocks + create zh-CN fusion collections block.
 *
 * Run AFTER child snapshots exist:
 *   bun run scripts/blocks/manual/zh-fusion-collections.ts
 * Then:
 *   bun run scripts/blocks/manual/register-zh-fusion-collections.ts
 */

import {
	createCollection,
	registerHiddenChildren,
	warmCollectionPreviewR2,
} from "../lib/register-collection.js";

import { franchises } from "../lib/zh-fusion-collections.js";

const LANGUAGE = "zh-CN";
const COLLECTION_TITLE = "全球电影系列合集";

const { ready, registered, existing } = await registerHiddenChildren(
	franchises,
	{
		category: "movie",
		mediaType: "movie",
		language: LANGUAGE,
		strict: true,
	},
);
console.log(
	`✓ hidden blocks: ${registered} new, ${existing} existing, ${ready.length} ready`,
);

const { blockId, itemCount } = await createCollection({
	title: COLLECTION_TITLE,
	category: "movie",
	mode: "custom",
	style: "image-portrait",
	language: LANGUAGE,
	children: ready,
});
console.log(`✓ collection ${blockId} (${itemCount} items)`);

await warmCollectionPreviewR2(blockId);
