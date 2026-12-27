import { fetchTmdb, tmdbPaths } from "./tmdb";

// Başlığı farklı yazılan bilinen yapımlar: aranan kelime → TMDB'deki yazımı
const ALIASES = {
  seven: ["se7en"],
  yedi: ["se7en"],
  megan: ["m3gan"],
  simone: ["s1m0ne"],
  walle: ["wall-e"],
  "wall e": ["wall-e"],
  numbers: ["numb3rs"],
  alien3: ["alien³"],
};

export const normalize = (text = "") =>
  text
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const variants = (query) => {
  const key = normalize(query);
  return [query, ...(ALIASES[key] ?? []), ...(ALIASES[key.replace(/ /g, "")] ?? [])];
};

// Sonucun aramaya ne kadar uyduğu; bilinen ve çok oylanan yapımlar öne çıkar
const score = (item, targets) => {
  const titles = [item.title, item.name, item.original_title, item.original_name]
    .filter(Boolean)
    .map(normalize);
  let match = 0;
  for (const t of targets) {
    for (const title of titles) {
      if (title === t) match = Math.max(match, 1000);
      else if (title.startsWith(`${t} `) || title.endsWith(` ${t}`)) match = Math.max(match, 350);
      else if (` ${title} `.includes(` ${t} `)) match = Math.max(match, 200);
      else if (title.includes(t)) match = Math.max(match, 60);
    }
  }
  const votes = Math.log10((item.vote_count ?? 0) + 1) * 110;
  const popular = Math.log10((item.popularity ?? 0) + 1) * 40;
  return match + votes + popular;
};

// İlk sayfa: aramanın ve yazım çeşitlerinin ilk iki sayfası birleşip yeniden sıralanır
export async function smartSearch(query, signal) {
  const queries = variants(query);
  const paths = queries.flatMap((q, i) =>
    i === 0 ? [tmdbPaths.search(q, 1), tmdbPaths.search(q, 2)] : [tmdbPaths.search(q, 1)],
  );
  const pages = await Promise.all(paths.map((p) => fetchTmdb(p, signal).catch(() => null)));
  const seen = new Set();
  const items = [];
  pages.forEach((page) =>
    page?.results.forEach((item) => {
      const key = `${item.media_type}_${item.id}`;
      if (item.media_type === "person" || !item.poster_path || seen.has(key)) return;
      seen.add(key);
      items.push(item);
    }),
  );
  const targets = queries.map(normalize);
  return {
    results: items
      .map((item) => ({ item, s: score(item, targets) }))
      .sort((a, b) => b.s - a.s)
      .map(({ item }) => item),
    // "Daha fazla" ana aramanın 3. sayfasından devam eder
    totalPages: pages[0]?.total_pages ?? 1,
  };
}
