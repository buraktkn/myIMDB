import { useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl } from "../../services/tmdb";
import { MONTHS } from "./format";

const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const pad = (n) => String(n).padStart(2, "0");

// Günlüğün takvim görünümü: her güne o gün izlenenlerin afişi
export default function DiaryCalendar({ logs }) {
  const latest = logs[0]?.watchedOn ?? new Date().toISOString().slice(0, 10);
  const [month, setMonth] = useState(latest.slice(0, 7));
  const [y, m] = month.split("-").map(Number);
  const byDay = new Map();
  logs.forEach((l) => {
    if (!l.watchedOn?.startsWith(month)) return;
    const d = Number(l.watchedOn.slice(8));
    byDay.set(d, [...(byDay.get(d) ?? []), l]);
  });
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7; // pazartesi başlar
  const days = new Date(y, m, 0).getDate();
  const shift = (n) => {
    const d = new Date(y, m - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  };
  const count = [...byDay.values()].reduce((s, l) => s + l.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => shift(-1)} aria-label="Önceki ay" className="w-10 h-10 rounded-full bg-koltuk hover:bg-cizgi">‹</button>
        <h3 className="font-afis text-2xl font-extrabold text-isik flex-1 text-center">
          {MONTHS[m - 1]} {y} <span className="text-los text-base font-normal">· {count} kayıt</span>
        </h3>
        <button onClick={() => shift(1)} aria-label="Sonraki ay" className="w-10 h-10 rounded-full bg-koltuk hover:bg-cizgi">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
        {DAYS.map((d) => <span key={d} className="text-[11px] text-los font-bold">{d}</span>)}
        {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1;
          const list = byDay.get(day) ?? [];
          const log = list[0];
          return (
            <div key={day} className="relative aspect-[2/3] rounded-md sm:rounded-lg bg-koltuk/60 overflow-hidden">
              {log ? (
                <Link to={`/${log.media.media_type}/${log.media.id}`} title={list.map((l) => l.media.title).join(", ")} className="block w-full h-full">
                  <img src={imageUrl(log.poster || log.media.poster_path, "w185")} alt={log.media.title} loading="lazy" className="w-full h-full object-cover" />
                  {list.length > 1 && (
                    <span className="absolute top-0.5 right-0.5 text-[10px] font-bold bg-salon/85 text-isik rounded-full px-1.5">+{list.length - 1}</span>
                  )}
                </Link>
              ) : null}
              <span className={`absolute bottom-0.5 left-1 text-[10px] sm:text-xs font-bold ${log ? "text-perde drop-shadow-[0_1px_2px_rgba(0,0,0,.9)]" : "text-los/70"}`}>{day}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
