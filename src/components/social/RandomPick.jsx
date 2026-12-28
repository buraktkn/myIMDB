import { useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl } from "../../services/tmdb";
import Dialog from "../Dialog";

const pickFrom = (list, not) => {
  const pool = list.length > 1 ? list.filter((m) => m !== not) : list;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
};

// İzleme listesinden rastgele bir yapım önerir
export default function RandomPick({ items, label = "🎲 Rastgele seç", className = "chip-off" }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("");
  const [pick, setPick] = useState(null);
  const pool = items.filter((m) => !type || m.media_type === type);
  if (!items.length) return null;

  const roll = (t = type) => {
    setType(t);
    setPick(pickFrom(items.filter((m) => !t || m.media_type === t), pick));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          roll(type);
        }}
        className={className}
      >
        {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Bu akşam ne izlesek?">
        <div className="flex gap-2">
          {[["", "Tümü"], ["movie", "Film"], ["tv", "Dizi"]].map(([v, l]) => (
            <button key={v} onClick={() => roll(v)} className={type === v ? "chip-on" : "chip-off"}>{l}</button>
          ))}
        </div>
        {pick ? (
          <div key={`${pick.media_type}${pick.id}`} className="pop flex gap-5 items-center">
            <img src={imageUrl(pick.poster_path, "w342")} alt="" className="w-32 sm:w-40 aspect-[2/3] rounded-xl object-cover shadow-2xl bg-cizgi" />
            <div className="space-y-3 min-w-0">
              <p className="font-afis text-3xl font-extrabold leading-tight break-words">{pick.title}</p>
              <p className="text-los text-sm">
                {pick.year} · {pick.media_type === "movie" ? "Film" : "Dizi"} · {pool.length} seçenek arasından
              </p>
              <Link to={`/${pick.media_type}/${pick.id}`} onClick={() => setOpen(false)} className="btn-isik">Sayfasına git</Link>
            </div>
          </div>
        ) : (
          <p className="text-los">Bu türde izleme listende yapım yok.</p>
        )}
        <button onClick={() => roll(type)} disabled={pool.length < 2} className="btn-cam w-full">🎲 Başka bir tane</button>
      </Dialog>
    </>
  );
}
