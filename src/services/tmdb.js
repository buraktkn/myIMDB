import axios from "axios";

const client = axios.create({
  baseURL: "https://api.themoviedb.org/3",
  params: {
    api_key: import.meta.env.VITE_TMDB_API_KEY,
    language: "tr-TR",
  },
});

// Platform ve yaş sınıfı bilgileri bu ülkeye göre alınır
export const REGION = "TR";

// Az oy almış yapımlar ortalamayı yanıltır; listeye girmek için gereken en az oy
export const tmdbPaths = {
  search: (query, page = 1) =>
    `/search/multi?include_adult=false&query=${encodeURIComponent(query)}&page=${page}`,
  discover: (
    mediaType,
    { genre, age, platforms = [], cast = [], crew = [], yearFrom, yearTo, minRating, sort, lang, company, country, keyword },
    page = 1,
  ) => {
    const dateField = mediaType === "movie" ? "primary_release_date" : "first_air_date";
    const sorts = {
      puan: "vote_average.desc",
      yeni: `${dateField}.desc`,
      eski: `${dateField}.asc`,
      oy: "vote_count.desc",
    };
    const params = new URLSearchParams({
      include_adult: false,
      sort_by: sorts[sort] ?? "popularity.desc",
      page,
    });
    if (genre) params.set("with_genres", genre);
    // Virgül: hepsi birlikte oynamış olsun
    if (cast.length) params.set("with_cast", cast.join(","));
    if (crew.length) params.set("with_crew", crew.join(","));
    if (yearFrom) params.set(`${dateField}.gte`, `${yearFrom}-01-01`);
    if (yearTo) params.set(`${dateField}.lte`, `${yearTo}-12-31`);
    // Puana göre sıralamada ya da puan sınırında az oylu yapımlar elenir
    if (minRating) params.set("vote_average.gte", minRating);
    if (minRating || sort === "puan") params.set("vote_count.gte", mediaType === "movie" ? 300 : 100);
    // Gelecekteki yapımlar "en yeni"de en üste çıkmasın
    if (sort === "yeni" && !yearTo) params.set(`${dateField}.lte`, new Date().toISOString().slice(0, 10));
    if (lang) params.set("with_original_language", lang);
    if (company) params.set("with_companies", company);
    if (country) params.set("with_origin_country", country);
    if (keyword) params.set("with_keywords", keyword);
    if (age) {
      params.set("certification_country", REGION);
      params.set("certification.lte", age);
    }
    if (platforms.length > 0) {
      params.set("watch_region", REGION);
      params.set("with_watch_providers", platforms.join("|"));
      params.set("with_watch_monetization_types", "flatrate|free|ads");
    }
    return `/discover/${mediaType}?${params}`;
  },
  searchPerson: (query) =>
    `/search/person?include_adult=false&query=${encodeURIComponent(query)}`,
  personCredits: (mediaType, id) => `/person/${id}/${mediaType}_credits`,
  person: (id) => `/person/${id}?append_to_response=combined_credits,translations`,
  providers: (mediaType) =>
    `/watch/providers/${mediaType}?watch_region=${REGION}`,
  season: (id, season) => `/tv/${id}/season/${season}`,
  recommendations: (mediaType, id) => `/${mediaType}/${id}/recommendations`,
  genres: (mediaType) => `/genre/${mediaType}/list`,
  trending: (mediaType) => `/trending/${mediaType}/week`,
  details: (mediaType, id) =>
    `/${mediaType}/${id}?append_to_response=credits,videos,recommendations,keywords,watch/providers,${mediaType === "movie" ? "release_dates" : "content_ratings"}&include_video_language=tr,en`,
};

// Oturum boyunca tutulur; geri dönünce sayfa beklemeden ve aynı konumda açılır.
const cache = new Map();
export const getCached = (path) => cache.get(path);

export const fetchTmdb = async (path, signal) => {
  if (cache.has(path)) return cache.get(path);
  const response = await client.get(path, { signal });
  cache.set(path, response.data);
  return response.data;
};

export const imageUrl = (path, size = "w500") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

// Detay yanıtından Türkiye yaş sınıfı, örn. "13+"; yoksa null
export const ageRating = (details) => {
  const entries =
    details.release_dates?.results ?? details.content_ratings?.results ?? [];
  const local = entries.filter((entry) => entry.iso_3166_1 === REGION);
  const rating = local
    .flatMap((entry) => entry.release_dates ?? [entry])
    .map((entry) => entry.certification || entry.rating)
    .find(Boolean);
  return rating?.startsWith("Genel") ? "Genel izleyici" : (rating ?? null);
};

// TMDB film ve dizilerde farklı alan adları kullanıyor; tek biçime çeviriyoruz.
export const toMedia = (item, mediaType = item.media_type) => ({
  id: item.id,
  media_type: mediaType,
  title: item.title || item.name || "İsimsiz",
  poster_path: item.poster_path || null,
  year: (item.release_date || item.first_air_date || "").substring(0, 4),
});
