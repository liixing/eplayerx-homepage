import type { PublishItem } from "../../../src/blocks/publish.js";
import { fetchGuduoDaily } from "../../../src/crawler/guduo.js";
import { fetchWithRetry } from "./http.js";

export async function fetchGuduoBillboardItems(
	category: "NETWORK_DRAMA" | "ALL_ANIME",
	max = 20,
): Promise<PublishItem[]> {
	const items = await fetchGuduoDaily(category, fetchWithRetry);
	return items.slice(0, max);
}
