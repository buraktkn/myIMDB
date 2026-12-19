import axios from "axios";

const client = axios.create({
  baseURL: "https://api.themoviedb.org/3",
  params: {
    api_key: import.meta.env.VITE_TMDB_API_KEY,
    language: "tr-TR",
  },
});

export const tmdbPaths = {
  search: (query) =>
    `/search/multi?include_adult=false&query=${encodeURIComponent(query)}`,
  trending: (mediaType) => `/trending/${mediaType}/week`,
  details: (mediaType, id) =>
    `/${mediaType}/${id}?append_to_response=credits,videos&include_video_language=tr,en`,
};

export const fetchTmdb = async (path, signal) => {
  const response = await client.get(path, { signal });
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
