import assert from "node:assert/strict";
import { test } from "node:test";
import home from "./index.js";
import { mainlandRoutes } from "./routes.js";

test("default routes never trust incoming API, image or host overrides", async () => {
	const res = await home.request(
		"https://example.org/routes/v1?apiBaseUrl=http://foo&routes=edge-7",
		{},
		{ MAINLAND_ROUTES: "" },
	);
	assert.equal(res.status, 200);
	assert.match(res.headers.get("Cache-Control") ?? "", /max-age=300/);
	assert.deepEqual(await res.json(), {
		version: 1,
		routes: [
			"104.21.43.36",
			"104.21.92.69",
			"172.67.187.163",
			"104.21.71.249",
			"104.21.16.1",
		],
	});
});

test("disable IP overrides on withdrawal or invalid configuration", () => {
	for (const value of [
		"mainland",
		"evil.net",
		"8.8.8.8",
		"104.15.255.255",
		"104.28.0.1",
		"172.72.0.1",
		"104.22.033.44",
		"104.22.33.256",
		"169.254.169.254",
		"fe80::1",
		"127.0.0.1",
		"104.21.43.36,standard",
		"104.21.16.1:443",
		"104.21.43.36,",
	]) {
		assert.deepEqual(mainlandRoutes(value).routes, []);
	}
});

test("only allow validated addresses in a deduplicated pool", async () => {
	const res = await home.request(
		"/routes/v1",
		{},
		{ MAINLAND_ROUTES: "104.21.16.1, 104.21.43.36,104.21.16.1" },
	);
	assert.deepEqual(await res.json(), {
		version: 1,
		routes: ["104.21.16.1", "104.21.43.36"],
	});
});

test("a sixth operator-supplied edge can join the pool without an app update", async () => {
	const pool = [...mainlandRoutes(undefined).routes, "104.22.33.44"];
	const response = await home.request(
		"/routes/v1",
		{},
		{ MAINLAND_ROUTES: pool.join(",") },
	);
	assert.deepEqual(await response.json(), { version: 1, routes: pool });
	const expanded = Array.from({ length: 10 }, (_, i) => `104.22.33.${i + 1}`);
	assert.deepEqual(mainlandRoutes(expanded.join(",")).routes, expanded);
	assert.deepEqual(
		mainlandRoutes([...expanded, "104.22.33.11"].join(",")).routes,
		[],
	);
	const otherRanges = ["172.71.255.254", "188.114.96.1", "104.27.255.254"];
	assert.deepEqual(mainlandRoutes(otherRanges.join(",")).routes, otherRanges);
});
