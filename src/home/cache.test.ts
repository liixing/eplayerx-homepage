import assert from "node:assert/strict";
import { test } from "node:test";
import home from "./index.js";

test("home caches only a valid decades collection and localizes each request independently", async (t) => {
	const original = globalThis.caches;
	t.after(() => {
		Object.defineProperty(globalThis, "caches", { configurable: true, value: original });
	});
	let entry: Response | undefined;
	const cache = {
		match: async () => entry?.clone(),
		put: async (_request: Request, value: Response) => { entry = value; },
	};
	Object.defineProperty(globalThis, "caches", { configurable: true, value: { default: cache } });
	let reads = 0;
	const db = {
		prepare: () => ({ bind: (id: string) => ({ all: async () => {
			reads++;
			if (reads === 1) throw new Error("D1 unavailable");
			const children = reads === 2 ? [] : [{ id: "A" }, { id: "B" }];
			return { results: [{ block_id: id, block_json: JSON.stringify({ preset: "collection-list", children }) }] };
		} }) }),
	};
	const request = (query: string) => home.request("/config/v2?" + query, {}, { DB: db });
	await request("language=zh-CN");
	await request("language=zh-CN");
	assert.equal(entry, undefined);
	const first = await request("language=zh-CN&apiBaseUrl=https://example.org&logoLanguage=original");
	const second = await request("language=en-US&timezone=UTC");
	assert.equal(reads, 3);
	assert.equal(first.headers.get("X-EplayerX-Cache"), "MISS");
	assert.equal(second.headers.get("X-EplayerX-Cache"), "HIT");
	const zh = await first.json() as any;
	const en = await second.json() as any;
	const collection = (data: any) => data.blocks.find((b: any) => b.preset === "collection-list");
	assert.notEqual(collection(zh).title, collection(en).title);
	assert.equal(en.apiBaseUrl, "http://localhost");
	assert.equal(en.blocks[0].source.query.logoLanguage, undefined);
	assert.equal(zh.blocks[0].source.query.logoLanguage, "original");
});
