/**
 * Register hidden blocks + create collection for arabic-fusion-collections.
 *
 * Run AFTER child snapshots exist:
 *   bun run scripts/blocks/manual/arabic-fusion-collections.ts
 * Then:
 *   bun run scripts/blocks/manual/register-ar-fusion-collections.ts
 */

import { spawnSync } from "node:child_process";
import {
	createCollection,
	registerHiddenChildren,
	warmCollectionPreviewR2,
} from "../lib/register-collection.js";
import { franchises } from "../lib/zh-fusion-collections.js";

const SUBMISSION_ID = "ee34bbaf8ace";
const LANGUAGE = "ar-SA";
const COLLECTION_TITLE = "الشبكات العالمية";

// Both locales have the same 286 franchises in the same order.
// Keep the Arabic snapshots and reuse the corresponding R2 posters.
const childEntries = franchises.map(({ blockId, title, image }) => ({
	blockId: blockId.replace("community-zh-", "community-ar-"),
	title,
	image,
}));

const { ready, registered, existing } = await registerHiddenChildren(
	childEntries,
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

const reviewedAt = new Date().toISOString();
const proc = spawnSync(
	"bunx",
	[
		"wrangler",
		"d1",
		"execute",
		"blocks",
		"--remote",
		"--command",
		`UPDATE submissions SET status='approved', block_id='${blockId}', item_count=${itemCount}, reviewed_at='${reviewedAt}' WHERE id='${SUBMISSION_ID}'`,
	],
	{ cwd: process.cwd(), stdio: ["ignore", "inherit", "inherit"] },
);
if (proc.status !== 0) process.exit(1);
console.log(`✓ submission ${SUBMISSION_ID} approved`);
