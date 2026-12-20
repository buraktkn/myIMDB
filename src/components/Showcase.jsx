import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl, toMedia } from "../services/tmdb";
import AddButton from "./AddButton";

const DURATION = 8000;
// Fare konumu: arka plan ters yöne kayar, projektör ışığı fareyi izler
const handlePointer = (event) => {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const box = el.getBoundingClientRect();
  el.style.setProperty("--px", (event.clientX - box.left) / box.width - 0.5);
  el.style.setProperty("--py", (event.clientY - box.top) / box.height - 0.5);
};

const prefersStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Haftanın öne çıkanları: kendiliğinden ilerleyen tam genişlik vitrin.
export default function Showcase({ items }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(prefersStill);
  const count = items.length;

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(
      () => setActive((current) => (current + 1) % count),
      DURATION,
    );
    return () => clearTimeout(timer);
  }, [active, paused, count]);

  const item = items[active];
  const media = toMedia(item);
  // Yalnızca komşu görseller yüklenir
  const isNear = (i) => [0, 1, count - 1].includes((i - active + count) % count);

  return (
    <section
      aria-label="Haftanın öne çıkanları"
      onPointerMove={handlePointer}
      className="showcase relative min-h-[100svh] flex flex-col justify-end overflow-hidden"
    >
      <div className="showcase-stage absolute inset-0 isolate">
      {items.map(
        (entry, i) =>
          isNear(i) && (
            <div key={entry.id} data-active={i === active} className="backdrop absolute inset-0">
              <img
                key={i === active ? "on" : "off"}
                src={imageUrl(entry.backdrop_path, "w1280")}
                alt=""
                className="w-full h-full object-cover object-top"
              />
            </div>
          ),
      )}
      </div>
      <div className="showcase-beam" />
      <div className="absolute inset-0 bg-gradient-to-t from-salon via-salon/55 to-salon/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-salon/85 via-salon/30 to-transparent" />

      <div className="wrap relative pt-32 pb-28 lg:pb-10 space-y-10">
        <div key={item.id} className="rise max-w-2xl space-y-5">
          <h2 className="title-reveal text-6xl sm:text-8xl lg:text-9xl line-clamp-3 pb-1">{media.title}</h2>
          <p className="font-semibold text-isik">
            {[
              media.media_type === "movie" ? "Film" : "Dizi",
              media.year,
              item.vote_count > 0 && `★ ${item.vote_average.toFixed(1)}`,
            ]
              .filter(Boolean)
              .join(" • ")}
          </p>
          <p className="text-perde/85 leading-relaxed line-clamp-3 max-w-xl">{item.overview}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/${media.media_type}/${media.id}`} state={{ media }} viewTransition className="btn-isik">
              İncele
            </Link>
            <div className="w-40">
              <AddButton key={item.id} media={media} />
            </div>
          </div>
        </div>

        <div className="flex items-end gap-2 sm:gap-3">
          {items.map((entry, i) => (
            <button
              key={entry.id}
              onClick={() => setActive(i)}
              aria-label={`${toMedia(entry).title} göster`}
              aria-current={i === active}
              className={`relative flex-1 max-w-[150px] overflow-hidden rounded-lg transition duration-300 ${
                i === active ? "opacity-100 -translate-y-1" : "opacity-50 hover:opacity-90"
              }`}
            >
              <img
                src={imageUrl(entry.backdrop_path, "w300")}
                alt=""
                className="w-full aspect-video object-cover"
              />
              {i === active && (
                <span
                  key={String(paused)}
                  className={`absolute inset-x-0 bottom-0 h-1 bg-isik ${paused ? "" : "progress"}`}
                  style={{ animationDuration: `${DURATION}ms` }}
                />
              )}
            </button>
          ))}
          <button
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Vitrini oynat" : "Vitrini duraklat"}
            className="shrink-0 w-10 h-10 rounded-full bg-perde/10 hover:bg-perde/20 backdrop-blur flex items-center justify-center transition"
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d={paused ? "M4 2l10 6-10 6z" : "M3 2h4v12H3zM9 2h4v12H9z"} />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
