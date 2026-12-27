import { useState } from "react";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths, toMedia } from "../services/tmdb";
import { mediaKey } from "../services/library";
import AddButton from "./AddButton";
import MediaCard, { MediaGrid } from "./MediaCard";
import { SkeletonGrid } from "./Feedback";

const MIN_RATING = 8;
const LIMIT = 10;

const pathFor = (seed) =>
  seed ? tmdbPaths.recommendations(seed.media_type, seed.id) : null;

// Birden çok sevilen içerikte önerilenler öne geçer, sonra öneri sırası belirler
const rank = (lists, seeds, excluded) => {
  const scores = new Map();
  lists.forEach((list, i) =>
    (list ?? []).forEach((entry, position) => {
      if (!entry.poster_path) return;
      const media = toMedia(entry, entry.media_type ?? seeds[i].media_type);
      const key = mediaKey(media);
      if (excluded.has(key)) return;
      const score = (scores.get(key)?.score ?? 0) + 1 / (position + 2);
      scores.set(key, { media, score });
    }),
  );
  return [...scores.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, LIMIT)
    .map(({ media }) => media);
};

// Kütüphane yüklendikten sonra gösterilmeli.
export default function ForYou({ items }) {
  // Açılıştaki kütüphane esas alınır; ekleme yapınca kartlar yer değiştirmez
  const [excluded] = useState(() => new Set(items.map(mediaKey)));
  const [seeds] = useState(() =>
    items
      .filter((item) => item.rating >= MIN_RATING)
      .sort(
        (a, b) =>
          b.rating - a.rating ||
          (b.addedAt?.toMillis?.() ?? 0) - (a.addedAt?.toMillis?.() ?? 0),
      )
      .slice(0, 3),
  );
  const first = useTmdb(pathFor(seeds[0]));
  const second = useTmdb(pathFor(seeds[1]));
  const third = useTmdb(pathFor(seeds[2]));
  const requests = [first, second, third];

  const loading = requests.some((r) => r.loading);
  const results = loading
    ? []
    : rank(requests.map((r) => r.data?.results), seeds, excluded);

  // Öneri gelmediyse (veya hata olduysa) bölümü hiç gösterme
  if (seeds.length > 0 && !loading && results.length === 0) return null;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-4xl sm:text-5xl">Senin için</h2>
        <p className="text-los">
          {seeds.length > 0
            ? `Yüksek puan verdiklerine göre: ${seeds.map((s) => s.title).join(", ")}`
            : "Kütüphanendeki içeriklere 8 veya üstü puan ver, önerilerin burada belirsin."}
        </p>
      </div>
      {loading && <SkeletonGrid />}
      {results.length > 0 && (
        <MediaGrid>
          {results.map((media, i) => (
            <MediaCard key={mediaKey(media)} media={media} index={i}>
              <AddButton media={media} />
            </MediaCard>
          ))}
        </MediaGrid>
      )}
    </section>
  );
}
