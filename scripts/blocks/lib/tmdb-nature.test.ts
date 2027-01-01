import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchNatureDocumentaries } from "./tmdb-nature.js";

test("nature TV matches any nature keyword across five pages in popularity order", async () => {
	const originalFetch = globalThis.fetch;
	try {
		let pages = 0;
		globalThis.fetch = async (input) => {
			const url = new URL((input as Request).url);
			assert.equal(url.pathname, "/3/discover/tv");
			assert.deepEqual(Object.fromEntries(url.searchParams), {
				page: String(++pages),
				language: "zh-CN",
				with_genres: "99",
				with_keywords: "221355|324404|305903|258138|234691|243655",
				without_genres: "10763,10764,10767",
				include_adult: "false",
				include_null_first_air_dates: "false",
				"vote_count.gte": "2",
				"vote_average.gte": "5",
				"first_air_date.lte": "2027-01-01",
				sort_by: "popularity.desc",
			});
			return Response.json({
				results: Array.from({ length: 20 }, (_, i) => ({
					id: 120 - (pages - 1) * 20 - i,
					name: "Show",
					poster_path: "/poster.jpg",
				})),
			});
		};
		const items = await fetchNatureDocumentaries(
			"token",
			new Date("2027-01-01T00:00:00Z"),
		);
		assert.equal(pages, 5);
		assert.deepEqual(
			items.map((item) => item.tmdbId),
			Array.from({ length: 100 }, (_, i) => 120 - i),
		);
	} finally {
		globalThis.fetch = originalFetch;
	}
});
