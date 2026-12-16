// https://episodehive.com/tv-shows/30-for-30#1
// ESPN's anthology is ranked by episode. Link each documentary to its own
// movie or miniseries, keeping the highest-ranked part of multipart releases.
import { type PublishItem, publishBlock } from "../../../src/blocks/publish.js";
import { releases } from "../lib/episodehive-30-for-30.js";

interface RankingPage {
	show: { tmdb_id: string };
	episodes: { episode_title: string; tconst: number }[];
	meta: { total_episodes: number; offset: number; complete: boolean };
}

async function fetchItems(): Promise<PublishItem[]> {
	const items = new Map<string, PublishItem>();
	const episodes = new Set<number>();
	let total: number | undefined;
	do {
		const url = `https://episodehive.com/api/v2/shows/30-for-30?limit=25&offset=${episodes.size}&sort=best`;
		const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
		if (!res.ok) throw new Error(`Episode Hive HTTP ${res.status}`);
		const page = (await res.json()) as RankingPage;
		total ??= page.meta.total_episodes;
		if (
			page.show.tmdb_id !== "31677" ||
			!page.meta.complete ||
			page.meta.total_episodes !== total ||
			page.meta.offset !== episodes.size ||
			!page.episodes.length
		) {
			throw new Error("Incomplete or inconsistent 30 for 30 ranking");
		}
		for (const episode of page.episodes) {
			if (episodes.has(episode.tconst))
				throw new Error("Duplicate episode across ranking pages");
			episodes.add(episode.tconst);
			const raw = episode.episode_title
				.trim()
				.replace("14 Days in Gainsville", "14 Days in Gainesville");
			// The U Part 2 is a separate film, so always try an exact match first.
			const title = Object.hasOwn(releases, raw)
				? raw
				: raw.replace(/:? (?:Part \d+|\((?:Part )?\d+\))$/, "");
			if (!Object.hasOwn(releases, title)) {
				console.warn(`Needs a reviewed TMDB id: ${raw}`);
				continue;
			}
			items.set(title, { title, ...releases[title] });
		}
	} while (episodes.size < total);
	if (episodes.size !== total || items.size !== Object.keys(releases).length) {
		throw new Error(
			"Missing reviewed 30 for 30 titles or inconsistent episode count",
		);
	}
	return [...items.values()];
}

await publishBlock({
	submissionId: "a314c2909905",
	blockId: "community-episodehive-30-for-30",
	mediaType: "movie",
	language: "zh-CN",
	useTmdbTitle: true,
	fetchItems,
});
