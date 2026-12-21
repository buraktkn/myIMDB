// IMDb Top 100 listesini IMDb'nin açık veri dosyalarından üretir ve TMDB kimlikleriyle eşler.
// Kullanım: node scripts/imdb-top.mjs <title.ratings.tsv.gz> <title.basics.tsv (gzip açılmış)> [--dry]
// Veri: https://datasets.imdbws.com (kişisel ve ticari olmayan kullanım). TMDB anahtarı .env'den okunur.
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";

const [ratingsPath, basicsPath, flag] = process.argv.slice(2);
const MIN_VOTES = 25000; // IMDb Top 250'nin oy sınırı
const PRIOR = 7.0; // ağırlıklı puanda ortalama puan
const COUNT = 100;
const lines = (path) =>
  createInterface({ input: path.endsWith(".gz") ? createReadStream(path).pipe(createGunzip()) : createReadStream(path) });

const ratings = new Map();
for await (const line of lines(ratingsPath)) {
  const [id, rating, votes] = line.split("\t");
  if (Number(votes) >= MIN_VOTES) ratings.set(id, [Number(rating), Number(votes)]);
}
const pools = { movie: [], tv: [] };
for await (const line of lines(basicsPath)) {
  const [id, type, title, , adult, year, , , genres] = line.split("\t");
  const r = ratings.get(id);
  if (!r || adult !== "0") continue;
  const kind = type === "movie" ? "movie" : type === "tvSeries" || type === "tvMiniSeries" ? "tv" : null;
  if (!kind) continue;
  const [rating, votes] = r;
  const score = (votes / (votes + MIN_VOTES)) * rating + (MIN_VOTES / (votes + MIN_VOTES)) * PRIOR;
  pools[kind].push({ id, title, year, genres, rating, votes, score });
}
for (const kind in pools) pools[kind].sort((a, b) => b.score - a.score || b.votes - a.votes);

if (flag === "--dry") {
  for (const kind in pools)
    console.log(kind + "\n" + pools[kind].slice(0, 25).map((t, i) => `${i + 1} ${t.title} ${t.year} ${t.rating} ${t.votes}`).join("\n"));
  process.exit(0);
}

const key = readFileSync(new URL("../.env", import.meta.url), "utf8").match(/VITE_TMDB_API_KEY=["']?([^"'\s]+)/)[1];
const find = async (imdb, kind) => {
  const url = `https://api.themoviedb.org/3/find/${imdb.id}?api_key=${key}&language=tr-TR&external_source=imdb_id`;
  const data = await (await fetch(url)).json();
  const hit = (kind === "movie" ? data.movie_results : data.tv_results)?.[0];
  if (!hit) return null;
  const date = kind === "movie" ? "release_date" : "first_air_date";
  const name = kind === "movie" ? "title" : "name";
  return {
    id: hit.id,
    imdb_id: imdb.id,
    [name]: hit[name] || imdb.title,
    [date]: hit[date],
    poster_path: hit.poster_path,
    backdrop_path: hit.backdrop_path,
    vote_average: imdb.rating,
    vote_count: imdb.votes,
  };
};
const out = { updated: new Date().toISOString().slice(0, 10), movie: [], tv: [] };
for (const kind of ["movie", "tv"]) {
  const pool = pools[kind].slice(0, COUNT + 20);
  for (let i = 0; i < pool.length && out[kind].length < COUNT; i += 10) {
    const batch = await Promise.all(pool.slice(i, i + 10).map((t) => find(t, kind)));
    for (const [j, item] of batch.entries()) {
      if (item && out[kind].length < COUNT) out[kind].push(item);
      else if (!item) console.warn("TMDB'de bulunamadı:", pool[i + j].id, pool[i + j].title);
    }
  }
}
writeFileSync(new URL("../src/data/imdbTop.json", import.meta.url), JSON.stringify(out));
console.log("yazıldı:", out.updated, out.movie.length, "film,", out.tv.length, "dizi");
