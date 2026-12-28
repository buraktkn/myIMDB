import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { fetchTmdb, tmdbPaths, toMedia } from "../services/tmdb";
import { mediaKey } from "../services/library";
import AddButton from "../components/AddButton";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import { SkeletonGrid } from "../components/Feedback";
import NotFound from "./NotFound";

const KINDS = {
  sirket: { label: "Stüdyo", param: "company" },
  ulke: { label: "Ülke", param: "country" },
  tema: { label: "Tema", param: "keyword" },
};
const SORTS = [
  { value: "", label: "Popüler" },
  { value: "puan", label: "En yüksek puan" },
  { value: "yeni", label: "En yeni" },
  { value: "eski", label: "En eski" },
];

function Results({ type, filters }) {
  const [pages, setPages] = useState(1);
  const key = `${type}${JSON.stringify(filters)}`;
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    setSeenKey(key);
    setPages(1);
  }
  return <PagedList type={type} filters={filters} pages={pages} onMore={() => setPages((p) => p + 1)} />;
}

function PagedList({ type, filters, pages, onMore }) {
  const { data, loading, error } = useAsync(
    async () => {
      const all = await Promise.all(
        Array.from({ length: pages }, (_, i) => fetchTmdb(tmdbPaths.discover(type, filters, i + 1))),
      );
      const seen = new Set();
      return {
        items: all.flatMap((d) => d.results).filter((m) => m.poster_path && !seen.has(m.id) && seen.add(m.id)),
        more: pages < Math.min(all[0]?.total_pages ?? 1, 20),
        total: all[0]?.total_results ?? 0,
      };
    },
    [type, JSON.stringify(filters), pages],
  );
  if (!data && loading) return <SkeletonGrid />;
  if (error && !data) return <p className="text-los text-center py-10">Sonuçlar yüklenemedi.</p>;
  if (!data.items.length) return <p className="text-los text-center py-16">Bu başlıkta yapım bulunamadı.</p>;
  return (
    <div className="space-y-8">
      <p className="text-sm text-los">{data.total.toLocaleString("tr-TR")} yapım</p>
      <MediaGrid>
        {data.items.map((item, i) => {
          const media = toMedia(item, type);
          return (
            <MediaCard key={mediaKey(media)} media={media} index={i % 20} morph={false}>
              <AddButton media={media} />
            </MediaCard>
          );
        })}
      </MediaGrid>
      {data.more && (
        <div className="text-center">
          <button onClick={onMore} disabled={loading} className="btn-cam">
            {loading ? "Yükleniyor..." : "Daha fazla göster"}
          </button>
        </div>
      )}
    </div>
  );
}

// Stüdyo, ülke ya da temaya göre film ve diziler
export default function Browse() {
  const { kind, id } = useParams();
  const [params, setParams] = useSearchParams();
  const meta = KINDS[kind];
  if (!meta || !/^[\w-]+$/.test(id)) return <NotFound />;
  const type = params.get("tur") === "tv" ? "tv" : "movie";
  const sort = params.get("sirala") ?? "";
  const name = params.get("ad") || id;
  const set = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const filters = { [meta.param]: id, sort };

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 space-y-8">
      <header className="rise space-y-3">
        <p className="text-sm text-los">
          <Link to="/search" className="hover:text-perde">Keşfet</Link> · {meta.label}
        </p>
        <h1 className="text-5xl sm:text-7xl break-words">{name}</h1>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        {[["movie", "Filmler"], ["tv", "Diziler"]].map(([v, label]) => (
          <button key={v} onClick={() => set("tur", v === "movie" ? "" : v)} className={type === v ? "chip-on" : "chip-off"}>
            {label}
          </button>
        ))}
        <select value={sort} onChange={(e) => set("sirala", e.target.value)} aria-label="Sırala" className="field !rounded-full px-3 py-1.5 text-sm ml-auto">
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      <Results type={type} filters={filters} />
    </div>
  );
}
