import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useProfile } from "../context/contexts";
import { deleteNotification, markNotificationsRead, subscribeNotifications } from "../services/social";
import Avatar from "../components/Avatar";
import { timeAgo } from "../components/social/format";

const TEXT = {
  follow: () => "seni takip etmeye başladı",
  like: (t) => (t.kind === "lists" ? `"${t.title}" listeni beğendi` : `${t.title ? `"${t.title}" ` : ""}incelemeni beğendi`),
  comment: (t) => (t.kind === "lists" ? `"${t.title}" listene yorum yaptı` : `${t.title ? `"${t.title}" ` : ""}incelemene yorum yaptı`),
  mention: () => "bir yorumda senden bahsetti",
  join: (t) => `"${t.title}" listene ortak olarak katıldı`,
};

const linkOf = (n) => {
  if (n.type === "follow") return `/u/${n.from.username}`;
  if (n.target?.kind === "lists") return `/liste/${n.target.id}`;
  if (n.target?.kind === "logs") return `/inceleme/${n.target.id}`;
  return `/u/${n.from.username}`;
};

export default function Notifications() {
  const { user, loading } = useAuth();
  const { blocked } = useProfile();
  const [items, setItems] = useState(null);
  const uid = user?.uid;

  useEffect(() => {
    if (!uid) return;
    return subscribeNotifications(uid, setItems, (e) => console.error("Bildirimler okunamadı:", e));
  }, [uid]);

  // Sayfa açıkken gelenler de okunmuş sayılsın
  useEffect(() => {
    if (items?.some((n) => !n.read)) {
      const t = setTimeout(() => markNotificationsRead(items).catch(() => {}), 1500);
      return () => clearTimeout(t);
    }
  }, [items]);

  if (!loading && !user) {
    return (
      <div className="wrap pt-40 text-center space-y-4">
        <h1 className="text-5xl">Bildirimler</h1>
        <p className="text-los">Bildirimlerini görmek için giriş yap.</p>
        <Link to="/login" className="btn-isik">Giriş Yap</Link>
      </div>
    );
  }

  const visible = (items ?? []).filter((n) => !blocked.has(n.from?.uid));

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 max-w-2xl space-y-8">
      <h1 className="rise text-6xl">Bildirimler</h1>
      {!items ? (
        <div className="skeleton h-40 rounded-2xl" />
      ) : visible.length === 0 ? (
        <p className="text-los bg-koltuk/50 rounded-2xl p-10 text-center">
          Henüz bildirim yok. Biri seni takip edince, incelemeni beğenince ya da yorum yapınca burada görürsün.
        </p>
      ) : (
        <ul className="divide-y divide-cizgi bg-koltuk/60 rounded-2xl">
          {visible.map((n) => (
            <li key={n.id} className={`flex items-center gap-3 p-4 ${n.read ? "" : "bg-isik/5"}`}>
              <Avatar person={n.from} size="w-10 h-10" />
              <Link to={linkOf(n)} className="flex-1 min-w-0 text-sm">
                <span className="font-bold">{n.from.displayName}</span>{" "}
                <span className="text-perde/85">{(TEXT[n.type] ?? (() => ""))(n.target ?? {})}</span>
                <span className="block text-xs text-los mt-0.5">{timeAgo(n.createdAt)}</span>
              </Link>
              {!n.read && <span className="w-2 h-2 rounded-full bg-kadife shrink-0" aria-label="Okunmamış" />}
              <button
                onClick={() => deleteNotification(n.id)}
                aria-label="Bildirimi sil"
                className="w-8 h-8 rounded-full text-los hover:text-perde hover:bg-perde/10 shrink-0"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
