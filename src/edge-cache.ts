import type { Context } from "hono";

export function defaultCache(): Cache | undefined {
	if (typeof caches !== "undefined") {
		return (caches as unknown as { default?: Cache }).default;
	}
}

export async function putCached(cache: Cache, key: Request, response: Response) {
	try {
		await cache.put(key, response);
	} catch {
		// Cache storage is optional. Keep serving the original response.
	}
}

export function runInBackground(c: Context, task: Promise<void>): boolean {
	try {
		c.executionCtx.waitUntil(task);
		return true;
	} catch {
		// Standalone Hono and Bun requests have no Worker execution context.
		return false;
	}
}

// Add these only to the outgoing response, never to a shared cache entry.
export function reportCache(
	c: Context,
	status: "HIT" | "MISS" | "COALESCED" | "BYPASS",
	started: number,
) {
	c.header("X-EplayerX-Cache", status);
	c.header("Server-Timing", `app;dur=${Math.max(0, Date.now() - started)}`);
}
