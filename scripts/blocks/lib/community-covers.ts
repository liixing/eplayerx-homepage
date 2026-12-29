import { publicAssetUrl } from "../../../src/blocks/storage.js";

// Only resolve artwork actually mirrored to R2. New upstream entries
// must not be assigned a guessed object URL.
const mirrors = new Map<string, string>();

function register(prefix: string, extension: string, suffixes: string[]) {
	for (const suffix of suffixes) {
		const id = `${prefix}-${suffix}`;
		mirrors.set(
			id,
			publicAssetUrl(`blocks/covers/community/v1/${id}.${extension}`),
		);
	}
}

register("community-ar-anime-genre", "jpg", [
	"horror",
	"isekai",
	"mecha",
	"seinen",
	"shoujo",
	"shounen",
	"slice-of-life",
]);
register("community-en-mdblist-genres", "jpg", [
	"action",
	"animation",
	"anime",
	"comedy",
	"documentary",
	"drama",
	"horror",
	"miniseries",
	"romance",
	"scifi",
	"thriller",
	"war",
	"westren",
]);
register("community-en-mdblist-streaming", "jpg", [
	"apple-tv",
	"disney",
	"hbo-max",
	"hulu",
	"netflix",
	"paramount",
	"peacock",
	"prime-video",
	"shahid",
	"starz",
]);
register("community-msa", "png", [
	"apple-tv",
	"crunchyroll",
	"disney",
	"hbo-max",
	"hulu",
	"netflix",
	"paramount",
	"peacock",
	"prime-video",
]);

export function communityCover(blockId: string): string | undefined {
	return mirrors.get(blockId);
}
