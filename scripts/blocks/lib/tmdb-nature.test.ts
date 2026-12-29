import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchNatureDocumentaries } from "./tmdb-nature.js";

test("nature TV prioritizes premieres and fills 20 slots across a leap year", async () => {
	const originalFetch = globalThis.fetch;
	try {
		const queries: URLSearchParams[] = [];
		globalThis.fetch = async (input) => {
			const url = new URL((input as Request).url);
			assert.equal(url.pathname, "/3/discover/tv");
			const params = url.searchParams;
			queries.push(params);
			assert.equal(params.get("with_genres"), "99");
			assert.equal(params.get("without_genres"), "10763,10764,10767");
			assert.equal(params.get("vote_count.gte"), "5");
			assert.equal(params.get("vote_average.gte"), "6");
			assert.equal(params.get("sort_by"), "popularity.desc");
			const length = queries.length === 1 ? 2 : 20;
			return Response.json({
				results: Array.from({ length }, (_, i) => ({
					id: length * 10 + i,
					name: "Show",
					poster_path: "/poster.jpg",
				})),
			});
		};
		const items = await fetchNatureDocumentaries(
			"token",
			new Date("2026-12-29T00:00:00Z"),
		);
		assert.equal(queries.length, 2);
		const [current, older] = queries;
		assert.equal(current.get("first_air_date.gte"), "2026-01-01");
		assert.equal(current.get("first_air_date.lte"), "2026-12-29");
		assert.match(current.get("with_keywords") ?? "", /221355\|324404/);
		assert.equal(older.get("first_air_date.gte"), "2023-12-30");
		assert.equal(older.get("first_air_date.lte"), "2025-12-31");
		assert.equal(older.get("with_keywords"), "221355");
		assert.equal(items.length, 20);
		assert.deepEqual(
			items.slice(0, 3).map((item) => item.tmdbId),
			[20, 21, 200],
		);
	} finally {
		globalThis.fetch = originalFetch;
	}
});
