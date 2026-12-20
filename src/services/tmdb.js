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
const TOP_MIN_VOTES = { movie: 8000, tv: 2500 };

export const tmdbPaths = {
  search: (query, page = 1) =>
    `/search/multi?include_adult=false&query=${encodeURIComponent(query)}&page=${page}`,
  discover: (mediaType, { genre, age, platforms = [] }, page = 1) => {
    const params = new URLSearchParams({
      include_adult: false,
      sort_by: "popularity.desc",
      page,
    });
    if (genre) params.set("with_genres", genre);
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
  providers: (mediaType) =>
    `/watch/providers/${mediaType}?watch_region=${REGION}`,
  season: (id, season) => `/tv/${id}/season/${season}`,
  recommendations: (mediaType, id) => `/${mediaType}/${id}/recommendations`,
  genres: (mediaType) => `/genre/${mediaType}/list`,
  top: (mediaType, page = 1) =>
    `/discover/${mediaType}?include_adult=false&sort_by=vote_average.desc&vote_count.gte=${TOP_MIN_VOTES[mediaType]}&page=${page}`,
  trending: (mediaType) => `/trending/${mediaType}/week`,
  details: (mediaType, id) =>
    `/${mediaType}/${id}?append_to_response=credits,videos,recommendations,watch/providers,${mediaType === "movie" ? "release_dates" : "content_ratings"}&include_video_language=tr,en`,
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
