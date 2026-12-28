import { useEffect, useRef } from "react";
import { useLibrary, useProfile } from "../../context/contexts";
import { mediaKey } from "../../services/library";
import { clearWatchlist, saveWatchlist } from "../../services/social";

// Profilde "izleme listem herkese açık" seçiliyse kütüphanedeki "İzlenecek"leri
// herkese açık kopyaya yazar; kapatılınca kopyayı siler. Kütüphane gizli kalır.
export default function WatchlistSync() {
  const { profile } = useProfile();
  const { items, loading } = useLibrary();
  const last = useRef("");
  const uid = profile?.id;
  const on = Boolean(profile?.watchlistPublic);
  const watchlist = items.filter((i) => i.status === "İzlenecek");
  const signature = on ? watchlist.map(mediaKey).sort().join(",") : "off";

  useEffect(() => {
    if (!uid || loading) return;
    const key = `${uid}|${signature}`;
    if (last.current === key) return;
    const t = setTimeout(() => {
      last.current = key;
      (on ? saveWatchlist(uid, watchlist) : clearWatchlist(uid)).catch((e) =>
        console.error("İzleme listesi eşitlenemedi:", e),
      );
    }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, loading, signature]);

  return null;
}
