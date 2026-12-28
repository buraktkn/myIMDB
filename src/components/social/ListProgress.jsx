import { useAuth, useLibrary } from "../../context/contexts";
import { mediaKey } from "../../services/library";

// "Bu listenin 37/100'ünü izledin" çubuğu. keys: listedeki yapımların anahtarları
export default function ListProgress({ keys, className = "" }) {
  const { user } = useAuth();
  const { items } = useLibrary();
  if (!user || !keys.length) return null;
  const watched = new Set(items.filter((i) => i.status === "İzlendi").map(mediaKey));
  const seen = keys.filter((k) => watched.has(k)).length;
  const pct = Math.round((seen / keys.length) * 100);
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-baseline justify-between text-sm">
        <span>
          <b className="text-isik tabular-nums">{seen}</b>
          <span className="text-los"> / {keys.length} izledin</span>
        </span>
        <span className="font-afis font-black text-xl text-isik tabular-nums">%{pct}</span>
      </div>
      <div className="h-2 rounded-full bg-cizgi overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Listede izlediklerin">
        <div className="h-full rounded-full bg-isik transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
