import { fetchTmdbDiscoverItems } from "./tmdb-discover.js";

export async function fetchNatureDocumentaries(
	token: string,
	today = new Date(),
) {
	return fetchTmdbDiscoverItems(
		token,
		"tv",
		{
			with_genres: "99",
			// Nature, wildlife or animal documentary, plants, plant life or flora.
			with_keywords: "221355|324404|305903|258138|234691|243655",
			withoutGenres: "10763,10764,10767",
			includeAdult: false,
			includeNullFirstAirDates: false,
			voteCountGte: 2,
			voteAverageGte: 5,
			firstAirDateLte: today.toISOString().slice(0, 10),
			sortBy: "popularity.desc",
		},
		"zh-CN",
		5, // 20 titles per page, up to 100 across all years.
	);
}
