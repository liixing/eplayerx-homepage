/** Public daily charts used by https://d2.guduomedia.com/. */
const charts = {
	NETWORK_DRAMA: { category: "DRAMA", sub: "NETWORK_DRAMA" },
	ALL_ANIME: { category: "ANIME", sub: "ALL" },
};

type RequestChart = (url: string, init: RequestInit) => Promise<Response>;
type RankRow = { display_name?: string; exact_name?: string };

export async function fetchGuduoDaily(
	chart: keyof typeof charts,
	request: RequestChart = fetch,
	now = new Date(),
): Promise<Array<{ title: string }>> {
	const params = new URLSearchParams({ ...charts[chart], type: "DAILY" });

	async function read<T>(path: string): Promise<T> {
		const response = await request(`https://d2.guduomedia.com/api/${path}`, {
			headers: {
				Accept: "application/json",
				Referer: "https://d2.guduomedia.com/",
			},
		});
		const source = `Guduo ${chart} /api/${path}`;
		if (!response.ok) throw new Error(`${source}: HTTP ${response.status}`);
		const data = (await response.json().catch(() => {
			throw new Error(`${source}: invalid JSON`);
		})) as T & { error?: string };
		if (data.error) throw new Error(`${source}: ${data.error}`);
		return data;
	}

	// Use published dates only. Keep the original 14-day freshness window.
	const calendar = await read<{ max?: string; days?: string[] }>(
		`days?${params}`,
	);
	const days = new Set([calendar.max, ...(calendar.days ?? [])]);
	// Shanghai is UTC+8. Generate ISO date keys independently of the runner's timezone.
	const shanghai = new Date(now.getTime() + 8 * 60 * 60 * 1000);
	for (let i = 0; i < 14; i++) {
		const day = shanghai.toISOString().slice(0, 10);
		shanghai.setUTCDate(shanghai.getUTCDate() - 1);
		if (!days.has(day)) continue;

		const { rows } = await read<{ rows?: RankRow[] }>(
			`rank?day=${day}&${params}&limit=20`,
		);
		if (!Array.isArray(rows))
			throw new Error(`Guduo ${chart}: missing rows for ${day}`);
		const items = rows.slice(0, 20).flatMap((row) => {
			const name = row.display_name?.trim() || row.exact_name?.trim();
			const title = name?.split(" ")[0];
			return title ? [{ title }] : [];
		});
		if (items.length) return items;
	}
	throw new Error(
		`Guduo ${chart}: no ranked titles in the last 14 days (latest published: ${calendar.max ?? "unknown"})`,
	);
}
