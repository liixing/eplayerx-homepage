/// <reference types="@cloudflare/workers-types" />

import app from "./index.js";
import { refreshTrendingRatings } from "./ratings/refresh.js";

type Env = Record<string, unknown>;

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext) {
		return app.fetch(request, env, ctx);
	},

	async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
		if (event.cron === "17 6 * * *") {
			ctx.waitUntil(refreshTrendingRatings());
			return;
		}
		const url = "http://localhost/crawler/cron/crawl-all";
		ctx.waitUntil(Promise.resolve(app.fetch(new Request(url, {
			headers: { Authorization: `Bearer ${process.env.BLOCKS_ADMIN_PASSWORD ?? ""}` },
		}), env, ctx)));
	},
};
