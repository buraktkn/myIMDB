import { useState } from "react";
import { useAuth, useProfile } from "../../context/contexts";
import LogCard from "./LogCard";
import LogDialog from "./LogDialog";
import AddToListDialog from "./AddToListDialog";

// Detay sayfasındaki "İzledim", "Listeye ekle" düğmeleri ve topluluk incelemeleri

export function MediaActions({ media, logs, onLogged }) {
  const { user } = useAuth();
  const [dialog, setDialog] = useState(null);
  const mine = user ? logs.filter((l) => l.uid === user.uid) : [];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setDialog("log")} className="btn-isik !px-3 text-sm">
          {mine.length ? "↻ Yine izledim" : "✓ İzledim"}
        </button>
        <button onClick={() => setDialog("list")} className="btn-cam !px-3 text-sm">☰ Listelerim</button>
      </div>
      {mine.length > 0 && (
        <p className="text-xs text-los text-center">
          {mine.length} kez günlüğüne ekledin ·{" "}
          <button onClick={() => setDialog({ edit: mine[0] })} className="font-bold text-perde hover:text-isik">
            son kaydı düzenle
          </button>
        </p>
      )}
      <LogDialog
        open={dialog === "log" || Boolean(dialog?.edit)}
        media={media}
        existing={dialog?.edit}
        onClose={(changed) => {
          setDialog(null);
          if (changed) onLogged();
        }}
      />
      <AddToListDialog open={dialog === "list"} onClose={() => setDialog(null)} media={media} />
    </div>
  );
}

export function CommunityScore({ logs }) {
  const rated = logs.filter((l) => l.rating > 0);
  if (!rated.length) return null;
  const avg = rated.reduce((s, l) => s + l.rating, 0) / rated.length;
  return (
    <div className="flex items-center gap-3" title="myIMDB üyelerinin ortalaması">
      <div className="w-16 h-16 rounded-full bg-isik text-salon grid place-items-center font-afis font-black text-2xl shadow-lg">
        {avg.toFixed(1)}
      </div>
      <div className="text-sm leading-tight">
        <p className="font-bold">myIMDB puanı</p>
        <p className="text-los">{rated.length} üye puanladı</p>
      </div>
    </div>
  );
}

export function MediaReviews({ logs }) {
  const { blocked } = useProfile();
  const reviews = logs.filter((l) => l.review && !blocked.has(l.uid));
  const sorted = [...reviews].sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));
  return (
    <section className="space-y-4">
      <h2 className="text-4xl sm:text-5xl">İncelemeler</h2>
      {sorted.length === 0 ? (
        <p className="text-los">Henüz inceleme yok. "İzledim" diyerek ilk incelemeyi sen yaz.</p>
      ) : (
        <div className="bg-koltuk/50 rounded-2xl px-4 sm:px-6">
          {sorted.slice(0, 20).map((log) => <LogCard key={log.id} log={log} showMedia={false} />)}
        </div>
      )}
    </section>
  );
}
