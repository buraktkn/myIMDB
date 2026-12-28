import { Link } from "react-router-dom";
import { useAuth, useProfile } from "../../context/contexts";
import { useAsync } from "../../hooks/useAsync";
import { mediaKey } from "../../services/library";
import { getFollowing, getListsWith } from "../../services/social";
import Avatar from "../Avatar";
import { RatingBadge } from "../StarRating";
import ListCard from "./ListCard";

// Detay sayfasında topluluk bölümü: takip ettiklerin, puan dağılımı, sayılar ve listeler

export function FriendsWatched({ logs }) {
  const { user } = useAuth();
  const following = useAsync(() => (user ? getFollowing(user.uid) : []), [user?.uid]);
  const ids = new Set(following.data ?? []);
  // Her arkadaşın en son kaydı
  const latest = new Map();
  logs.forEach((l) => {
    if (ids.has(l.uid) && !latest.has(l.uid)) latest.set(l.uid, l);
  });
  const friends = [...latest.values()];
  if (!user || !friends.length) return null;
  const rated = friends.filter((f) => f.rating > 0);
  const avg = rated.length ? rated.reduce((s, f) => s + f.rating, 0) / rated.length : null;
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-bold text-los">
        Takip ettiklerinden {friends.length} kişi izledi
        {avg && <span className="text-isik"> · ortalama {avg.toFixed(1)}</span>}
      </h3>
      <ul className="flex flex-wrap gap-3">
        {friends.slice(0, 12).map((f) => (
          <li key={f.uid} className="flex flex-col items-center gap-1 w-14">
            <Link to={f.review ? `/inceleme/${f.id}` : `/u/${f.username}`} title={`${f.displayName}${f.rating ? ` · ${f.rating}/10` : ""}`} className="relative">
              <Avatar person={f} size="w-12 h-12" link={false} />
              {f.liked && <span className="absolute -top-1 -right-1 text-kadife text-sm">♥</span>}
            </Link>
            <RatingBadge value={f.rating} className="text-sm" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RatingHistogram({ logs }) {
  const rated = logs.filter((l) => l.rating > 0);
  if (rated.length < 2) return null;
  const counts = Array.from({ length: 10 }, (_, i) => rated.filter((l) => l.rating === i + 1).length);
  const max = Math.max(...counts);
  return (
    <section className="space-y-2" aria-label="Puan dağılımı">
      <h3 className="text-sm font-bold text-los">Üyelerin puan dağılımı</h3>
      <div className="flex items-end gap-1 h-20">
        {counts.map((c, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end" title={`${i + 1} puan: ${c} kişi`}>
            <div className="w-full rounded-t bg-isik/80" style={{ height: `${max ? Math.max((c / max) * 100, c ? 6 : 2) : 2}%`, opacity: c ? 1 : 0.25 }} />
            <span className="text-[10px] text-los tabular-nums">{i + 1}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function MediaStats({ logs, media }) {
  const lists = useAsync(() => (media ? getListsWith(mediaKey(media)) : []), [media?.media_type, media?.id]);
  const watchers = new Set(logs.map((l) => l.uid)).size;
  const likes = new Set(logs.filter((l) => l.liked).map((l) => l.uid)).size;
  const reviews = logs.filter((l) => l.review).length;
  const listCount = lists.data?.length ?? 0;
  const stats = [
    { icon: "👁", label: "üye izledi", value: watchers },
    { icon: "♥", label: "beğendi", value: likes },
    { icon: "≡", label: "inceleme", value: reviews },
    { icon: "☰", label: "listede", value: lists.error ? "–" : listCount },
  ];
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="myIMDB istatistikleri">
      {stats.map((s) => (
        <span key={s.label} className="text-los">
          <span aria-hidden="true">{s.icon}</span> <b className="text-perde tabular-nums">{s.value}</b> {s.label}
        </span>
      ))}
    </div>
  );
}

export function ListsWithMedia({ media }) {
  const { blocked } = useProfile();
  const { data } = useAsync(() => (media ? getListsWith(mediaKey(media)) : []), [media?.media_type, media?.id]);
  const lists = (data ?? []).filter((l) => !blocked.has(l.ownerId));
  if (!lists.length) return null;
  return (
    <section className="space-y-6">
      <h2 className="text-4xl sm:text-5xl">Geçtiği listeler</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
        {lists.slice(0, 8).map((l) => <ListCard key={l.id} list={l} />)}
      </div>
    </section>
  );
}
