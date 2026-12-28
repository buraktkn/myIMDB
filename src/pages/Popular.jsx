import { Link } from "react-router-dom";
import { useProfile } from "../context/contexts";
import { useAsync } from "../hooks/useAsync";
import { getPublicLists, getWeekLogs } from "../services/social";
import { imageUrl } from "../services/tmdb";
import ListCard from "../components/social/ListCard";
import LogCard from "../components/social/LogCard";
import { TagChips } from "../components/social/TagInput";

export default function Popular() {
  const { blocked } = useProfile();
  const week = useAsync(getWeekLogs, []);
  const lists = useAsync(() => getPublicLists(), []);
  const logs = (week.data ?? []).filter((l) => !blocked.has(l.uid));

  // Haftanın en çok izlenenleri: farklı üye sayısına göre
  const byMedia = new Map();
  logs.forEach((l) => {
    const entry = byMedia.get(l.mediaKey) ?? { media: l.media, uids: new Set(), ratings: [] };
    entry.uids.add(l.uid);
    if (l.rating) entry.ratings.push(l.rating);
    byMedia.set(l.mediaKey, entry);
  });
  const watched = [...byMedia.values()].sort((a, b) => b.uids.size - a.uids.size).slice(0, 12);
  const reviews = logs
    .filter((l) => l.review)
    .sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0))
    .slice(0, 10);
  const tagCounts = new Map();
  logs.forEach((l) => (l.tags ?? []).forEach((t) => tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1)));
  const tags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([t]) => t);
  const popularLists = (lists.data ?? [])
    .filter((l) => !blocked.has(l.ownerId) && l.itemCount > 0)
    .sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0))
    .slice(0, 8);

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 space-y-16">
      <header className="rise space-y-3">
        <h1 className="text-6xl sm:text-8xl">Bu hafta <span className="text-isik">popüler</span></h1>
        <p className="text-los">myIMDB üyelerinin son 7 günde en çok izledikleri, beğendikleri ve konuştukları.</p>
      </header>

      <section className="space-y-6">
        <h2 className="text-4xl">Üyelerin en çok izledikleri</h2>
        {week.loading ? (
          <div className="skeleton h-48 rounded-2xl" />
        ) : watched.length ? (
          <ol className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {watched.map(({ media, uids, ratings }, i) => (
              <li key={`${media.media_type}${media.id}`}>
                <Link to={`/${media.media_type}/${media.id}`} className="group block space-y-2">
                  <div className="relative">
                    <img src={imageUrl(media.poster_path, "w342")} alt={media.title} loading="lazy" className="w-full aspect-[2/3] rounded-xl object-cover bg-cizgi transition group-hover:-translate-y-1" />
                    <span className="absolute -bottom-2 -left-1 font-afis font-black text-3xl text-isik drop-shadow-[0_2px_4px_rgba(0,0,0,.9)]">{i + 1}</span>
                  </div>
                  <p className="text-xs font-bold line-clamp-1 group-hover:text-isik">{media.title}</p>
                  <p className="text-[11px] text-los">
                    👁 {uids.size} üye
                    {ratings.length > 0 && ` · ${(ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)}`}
                  </p>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-los">Bu hafta henüz kayıt yok.</p>
        )}
      </section>

      {tags.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-4xl">Popüler etiketler</h2>
          <TagChips tags={tags} />
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-4xl">Haftanın popüler incelemeleri</h2>
        {reviews.length ? (
          <div className="bg-koltuk/50 rounded-2xl px-4 sm:px-6">
            {reviews.map((l) => <LogCard key={l.id} log={l} />)}
          </div>
        ) : (
          !week.loading && <p className="text-los">Bu hafta henüz inceleme yazılmadı.</p>
        )}
      </section>

      <section className="space-y-6">
        <h2 className="text-4xl">Popüler listeler</h2>
        {popularLists.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {popularLists.map((l) => <ListCard key={l.id} list={l} />)}
          </div>
        ) : (
          !lists.loading && <p className="text-los">Henüz herkese açık liste yok.</p>
        )}
      </section>
    </div>
  );
}
