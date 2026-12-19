import axios from "axios";

const client = axios.create({
  baseURL: "https://api.themoviedb.org/3",
  params: {
    api_key: import.meta.env.VITE_TMDB_API_KEY,
    language: "tr-TR",
  },
});

export const tmdbPaths = {
  search: (query, page = 1) =>
    `/search/multi?include_adult=false&query=${encodeURIComponent(query)}&page=${page}`,
  discover: (mediaType, genre, page = 1) =>
    `/discover/${mediaType}?include_adult=false&sort_by=popularity.desc&with_genres=${encodeURIComponent(genre)}&page=${page}`,
  season: (id, season) => `/tv/${id}/season/${season}`,
  recommendations: (mediaType, id) => `/${mediaType}/${id}/recommendations`,
  genres: (mediaType) => `/genre/${mediaType}/list`,
  trending: (mediaType) => `/trending/${mediaType}/week`,
  details: (mediaType, id) =>
    `/${mediaType}/${id}?append_to_response=credits,videos,recommendations&include_video_language=tr,en`,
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

// TMDB film ve dizilerde farklı alan adları kullanıyor; tek biçime çeviriyoruz.
export const toMedia = (item, mediaType = item.media_type) => ({
  id: item.id,
  media_type: mediaType,
  title: item.title || item.name || "İsimsiz",
  poster_path: item.poster_path || null,
  year: (item.release_date || item.first_air_date || "").substring(0, 4),
});
