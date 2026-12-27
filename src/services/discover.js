import { fetchTmdb, tmdbPaths } from "./tmdb";

export const DECADES = [
  { label: "2020'ler", from: "2020", to: "" },
  { label: "2010'lar", from: "2010", to: "2019" },
  { label: "2000'ler", from: "2000", to: "2009" },
  { label: "90'lar", from: "1990", to: "1999" },
  { label: "80'ler", from: "1980", to: "1989" },
  { label: "Daha eski", from: "", to: "1979" },
];

export const SORTS = [
  { value: "", label: "Popüler", title: "popüler" },
  { value: "puan", label: "En yüksek puan", title: "en yüksek puanlı" },
  { value: "yeni", label: "En yeni", title: "en yeni" },
  { value: "oy", label: "En çok oylanan", title: "en çok oylanan" },
  { value: "eski", label: "En eski", title: "en eski" },
];

const CREATOR_JOBS = ["Director", "Creator", "Series Director", "Showrunner"];

// Kişinin rol aldığı yapımların kimlikleri. role: "cast" ya da "crew"
export async function creditIds(mediaType, person, role) {
  const data = await fetchTmdb(tmdbPaths.personCredits(mediaType, person.id));
  const list = role === "cast" ? data.cast : data.crew.filter((c) => CREATOR_JOBS.includes(c.job));
  return list;
}
