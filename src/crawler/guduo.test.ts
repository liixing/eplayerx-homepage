import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchGuduoDaily } from "./guduo.js";

// Already January 1 in Shanghai.
const now = new Date("2026-12-31T16:15:00Z");

test("Guduo uses the network drama subchart and falls back only to published dates", async () => {
	const requests: string[] = [];
	const items = await fetchGuduoDaily(
		"NETWORK_DRAMA",
		async (input) => {
			const url = new URL(input);
			assert.equal(url.origin, "https://d2.guduomedia.com");
			assert.equal(url.searchParams.get("category"), "DRAMA");
			assert.equal(url.searchParams.get("sub"), "NETWORK_DRAMA");
			assert.equal(url.searchParams.get("type"), "DAILY");
			if (url.pathname === "/api/days") {
				return Response.json({
					max: "2027-01-01",
					days: ["2026-12-30", "2027-01-01"],
				});
			}
			assert.equal(url.pathname, "/api/rank");
			assert.equal(url.searchParams.get("limit"), "20");
			const day = url.searchParams.get("day");
			assert.ok(day);
			requests.push(day);
			return Response.json({
				rows:
					day === "2027-01-01"
						? []
						: [
								{ display_name: " 新聊斋 " },
								{ display_name: " " },
								{ exact_name: "明日乐园" },
							],
			});
		},
		now,
	);
	assert.deepEqual(requests, ["2027-01-01", "2026-12-30"]);
	assert.deepEqual(items, [{ title: "新聊斋" }, { title: "明日乐园" }]);
});

test("Guduo animation uses ANIME/ALL and keeps the existing season normalization", async () => {
	const items = await fetchGuduoDaily(
		"ALL_ANIME",
		async (input) => {
			const url = new URL(input);
			assert.equal(url.searchParams.get("category"), "ANIME");
			assert.equal(url.searchParams.get("sub"), "ALL");
			return url.pathname === "/api/days"
				? Response.json({ max: "2026-12-31" })
				: Response.json({ rows: [{ display_name: "镇魂街 第五季" }] });
		},
		now,
	);
	assert.deepEqual(items, [{ title: "镇魂街" }]);
});

test("Guduo rejects stale charts and reports upstream failures directly", async () => {
	await assert.rejects(
		fetchGuduoDaily(
			"NETWORK_DRAMA",
			async () => Response.json({ max: "2026-12-18", days: ["2026-12-18"] }),
			now,
		),
		/no ranked titles/,
	);
	await assert.rejects(
		fetchGuduoDaily(
			"NETWORK_DRAMA",
			async () => new Response("Not Found", { status: 404 }),
			now,
		),
		/NETWORK_DRAMA .*days.*HTTP 404/,
	);
	await assert.rejects(
		fetchGuduoDaily(
			"NETWORK_DRAMA",
			async (input) =>
				input.includes("/days?")
					? Response.json({ max: "2026-12-31" })
					: Response.json({ error: "invalid category" }),
			now,
		),
		/rank.*invalid category/,
	);
});
