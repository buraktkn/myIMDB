import { useEffect, useRef, useState } from "react";
import { useToast } from "../../context/contexts";
import { Link } from "react-router-dom";
import { imageUrl } from "../../services/tmdb";
import { averageOf } from "../../services/social";
import Avatar from "../Avatar";
import Dialog from "../Dialog";

// Ortakların puanları, ortalama ve kendi puanını seçme kutusu
function SharedScore({ item, scores, members, myUid, canRate, onRate, shared }) {
  const mine = scores?.[myUid] ?? 0;
  const avg = averageOf(scores);
  const raters = Object.entries(scores ?? {}).filter(([, v]) => v > 0);
  return (
    <div className="flex items-center gap-3 shrink-0">
      {shared && raters.length > 0 && (
        <ul className="hidden sm:flex -space-x-1.5" aria-label="Ortakların puanları">
          {raters.map(([uid, v]) => (
            <li key={uid} className="relative" title={`${members?.[uid]?.displayName ?? "Ortak"}: ${v}/10`}>
              <Avatar person={members?.[uid] ?? {}} size="w-7 h-7" link={false} />
              <span className="absolute -bottom-1.5 -right-1 min-w-[1.1rem] h-[1.1rem] px-0.5 rounded-full bg-salon text-[10px] font-bold text-isik grid place-items-center border border-cizgi">
                {v}
              </span>
            </li>
          ))}
        </ul>
      )}
      {canRate && (
        <select
          value={mine}
          onChange={(e) => onRate(item.key, Number(e.target.value))}
          aria-label={`${item.title} için puanın`}
          className="field !rounded-full px-2 py-1.5 text-xs text-perde"
        >
          <option value={0}>Puanın</option>
          {Array.from({ length: 10 }, (_, i) => 10 - i).map((n) => (
            <option key={n} value={n}>{n}/10</option>
          ))}
        </select>
      )}
      <div className="text-center w-14" title={avg ? (shared ? `${avg.count} kişinin ortalaması` : "Puan") : "Henüz puan yok"}>
        <p className={`font-afis font-black text-2xl leading-none tabular-nums ${avg ? "text-isik" : "text-los/50"}`}>
          {avg ? avg.avg.toFixed(1) : "–"}
        </p>
        <p className="text-[10px] text-los">{shared ? (avg ? `${avg.count} puan` : "ortak puan") : "/10"}</p>
      </div>
    </div>
  );
}

const move = (items, from, to) => {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

// Sürükle-bırak (fare) ve yukarı/aşağı düğmeleri (dokunmatik) ile sıralama.
// editable değilse salt okunur numaralı liste gösterir.
export default function SortableItems({
  items,
  onChange,
  ranked = true,
  editable = false,
  onNote,
  // Ortak puan: verilirse her satırda ortalama gösterilir
  ratings,
  members,
  myUid,
  canRate = false,
  shared = true,
  onRate,
}) {
  const showToast = useToast();
  // Geri alırken listenin o anki hâline eklemek için
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  }, [items]);
  const [dragging, setDragging] = useState(null);
  // Çarpıya basınca önce sorulur
  const [asking, setAsking] = useState(null);

  // Yanlışlıkla silmeye karşı: çıkarılan yapım "Geri Al" ile eski yerine döner
  const removeAt = (i) => {
    const removed = items[i];
    onChange(items.filter((_, j) => j !== i));
    showToast(`"${removed.title}" listeden çıkarıldı.`, {
      action: {
        label: "Geri Al",
        onClick: () => {
          const current = latest.current;
          if (current.some((it) => it.key === removed.key)) return;
          const next = [...current];
          next.splice(Math.min(i, next.length), 0, removed);
          onChange(next);
        },
      },
    });
  };
  const [over, setOver] = useState(null);

  const drop = (to) => {
    if (dragging !== null && dragging !== to) onChange(move(items, dragging, to));
    setDragging(null);
    setOver(null);
  };

  const askIndex = items.findIndex((it) => it.key === asking);
  const confirmRemove = () => {
    if (askIndex >= 0) removeAt(askIndex);
    setAsking(null);
  };

  return (
    <>
    <Dialog open={askIndex >= 0} onClose={() => setAsking(null)} title="Listeden çıkarılsın mı?">
      <p className="text-los">
        <b className="text-perde">{items[askIndex]?.title}</b> listeden çıkarılacak.
      </p>
      <div className="flex gap-3">
        <button onClick={() => setAsking(null)} className="btn-cam flex-1" autoFocus>Vazgeç</button>
        <button onClick={confirmRemove} className="btn flex-1 bg-kadife text-white">Çıkar</button>
      </div>
    </Dialog>
    <ol className="space-y-2">
      {items.map((item, i) => (
        <li
          key={item.key ?? `${item.media_type}_${item.id}`}
          draggable={editable}
          onDragStart={() => setDragging(i)}
          onDragOver={(e) => {
            if (!editable) return;
            e.preventDefault();
            setOver(i);
          }}
          onDragEnd={() => {
            setDragging(null);
            setOver(null);
          }}
          onDrop={() => drop(i)}
          className={`flex items-center gap-3 sm:gap-4 p-2 sm:p-3 rounded-2xl bg-koltuk/70 border transition ${
            over === i && dragging !== i ? "border-isik" : "border-transparent"
          } ${dragging === i ? "opacity-40" : ""} ${editable ? "cursor-grab active:cursor-grabbing" : ""}`}
        >
          {ranked && (
            <span className="font-afis font-black text-3xl sm:text-4xl w-10 sm:w-14 text-center text-isik tabular-nums shrink-0">
              {i + 1}
            </span>
          )}
          <Link to={`/${item.media_type}/${item.id}`} className="shrink-0" draggable={false}>
            <img
              src={imageUrl(item.poster_path, "w92")}
              alt=""
              draggable={false}
              className="w-12 sm:w-14 aspect-[2/3] rounded-md object-cover bg-cizgi"
            />
          </Link>
          <div className="flex-1 min-w-0">
            <Link to={`/${item.media_type}/${item.id}`} className="font-bold hover:text-isik transition line-clamp-1" draggable={false}>
              {item.title}
            </Link>
            <p className="text-xs text-los">
              {[item.year, item.media_type === "movie" ? "Film" : "Dizi"].filter(Boolean).join(" • ")}
            </p>
            {onNote && editable ? (
              <input
                defaultValue={item.note || ""}
                maxLength={200}
                placeholder="Not ekle (isteğe bağlı)"
                aria-label={`${item.title} için not`}
                onBlur={(e) => e.target.value !== (item.note || "") && onNote(i, e.target.value)}
                className="mt-1 w-full bg-transparent text-sm text-perde/80 placeholder-los/60 border-b border-transparent focus:border-cizgi focus:outline-none"
              />
            ) : (
              item.note && <p className="text-sm text-perde/80 mt-1 italic line-clamp-2">{item.note}</p>
            )}
          </div>
          {ratings && !editable && (
            <SharedScore
              item={item}
              scores={ratings[item.key]}
              members={members}
              myUid={myUid}
              canRate={canRate}
              shared={shared}
              onRate={onRate}
            />
          )}
          {editable && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onChange(move(items, i, i - 1))}
                disabled={i === 0}
                aria-label={`${item.title} yukarı taşı`}
                className="w-8 h-8 rounded-full bg-perde/10 hover:bg-perde/20 disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => onChange(move(items, i, i + 1))}
                disabled={i === items.length - 1}
                aria-label={`${item.title} aşağı taşı`}
                className="w-8 h-8 rounded-full bg-perde/10 hover:bg-perde/20 disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => setAsking(item.key)}
                aria-label={`${item.title} listeden çıkar`}
                className="w-8 h-8 ml-2 rounded-full bg-perde/10 hover:bg-kadife hover:text-white"
              >
                ✕
              </button>
            </div>
          )}
        </li>
      ))}
    </ol>
    </>
  );
}

// Afiş şeridi: liste kartlarında kapak olarak
export function PosterStack({ items, count = 5 }) {
  const shown = items.slice(0, count);
  return (
    <div className="flex">
      {Array.from({ length: count }, (_, i) => {
        const item = shown[i];
        return (
          <div
            key={i}
            className="w-1/5 aspect-[2/3] rounded-md overflow-hidden bg-cizgi border-2 border-salon shadow-lg -ml-3 first:ml-0"
            style={{ zIndex: count - i }}
          >
            {item?.poster_path && (
              <img src={imageUrl(item.poster_path, "w185")} alt="" loading="lazy" className="w-full h-full object-cover" />
            )}
          </div>
        );
      })}
    </div>
  );
}
