import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl, toMedia } from "../services/tmdb";

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// İlk 10 afiş iskambil yelpazesi gibi açılır: açılışta desteden dağıtılıp ters çevrilir.
// Sırayla biri öne çıkar (üzerine gelince ya da odaklanınca o), tıklayınca sayfası açılır.
export default function TopFan({ list, mediaType, active, onActive }) {
  const items = list.slice(0, 10);
  const [paused, setPaused] = useState(false);
  const [still] = useState(prefersStill);
  const current = items[active] ? toMedia(items[active], mediaType) : null;

  useEffect(() => {
    if (still || paused) return;
    const timer = setInterval(() => onActive((index) => (index + 1) % items.length), 3200);
    return () => clearInterval(timer);
  }, [still, paused, items.length, onActive]);

  return (
    <div
      className="space-y-4"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <ol className="fan" aria-label="İlk 10">
        {items.map((item, i) => {
          const media = toMedia(item, mediaType);
          return (
            <li key={item.id} className="fan-card" data-on={i === active} style={{ "--i": i }}>
              <Link
                to={`/${mediaType}/${item.id}`}
                state={{ media }}
                viewTransition
                className="fan-inner"
                aria-label={`${i + 1}. sıra: ${media.title}`}
                onPointerEnter={() => onActive(i)}
                onFocus={() => onActive(i)}
              >
                <img src={imageUrl(item.poster_path, "w342")} alt="" className="fan-front" />
                <span className="fan-back" aria-hidden="true">
                  my<b>IMDB</b>
                </span>
              </Link>
              <span className="fan-rank" aria-hidden="true">
                {i + 1}
              </span>
            </li>
          );
        })}
      </ol>
      {current && (
        <p key={current.id} className="fan-caption" aria-hidden="true">
          <span className="text-isik">{active + 1}.</span> {current.title}
          <span className="text-los">
            {" "}
            · {current.year} · IMDb {items[active].vote_average.toFixed(1)}
          </span>
        </p>
      )}
    </div>
  );
}
