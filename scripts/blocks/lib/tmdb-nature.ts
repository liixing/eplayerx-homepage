import { fetchTmdbDiscoverItems } from "./tmdb-discover.js";

const filters = {
	with_genres: "99",
	withoutGenres: "10763,10764,10767",
	voteCountGte: 5,
	voteAverageGte: 6,
};

const day = (date: Date) => date.toISOString().slice(0, 10);

export async function fetchNatureDocumentaries(
	token: string,
	today = new Date(),
) {
	const year = today.getUTCFullYear();
	const premieres = await fetchTmdbDiscoverItems(
		token,
		"tv",
		{
			...filters,
			// New shows may only have wildlife documentary, wildlife, animals
			// & nature, prehistoric life or animal behaviour tags at first.
			with_keywords: "221355|324404|9902|284176|367071|252105",
			firstAirDateGte: `${year}-01-01`,
			firstAirDateLte: day(today),
		},
		"zh-CN",
	);
	if (premieres.length === 20) return premieres;

	const start = new Date(today);
	start.setUTCDate(start.getUTCDate() - 1095);
	const older = await fetchTmdbDiscoverItems(
		token,
		"tv",
		{
			...filters,
			with_keywords: "221355",
			firstAirDateGte: day(start),
			firstAirDateLte: `${year - 1}-12-31`,
		},
		"zh-CN",
	);
	return [...premieres, ...older].slice(0, 20);
}
