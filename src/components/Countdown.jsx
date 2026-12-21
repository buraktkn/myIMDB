import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl, toMedia } from "../services/tmdb";
import AddButton from "./AddButton";

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const stateOf = (index, step) => (index < step ? "past" : index === step ? "on" : "next");

// İlk 10 geri sayım: sahne ekrana sabitlenir, kaydırdıkça 10'dan 1'e iner.
// --t o anki sıranın ilerlemesidir (0-1): numaranın dolması ve afişin dönüşü buna bağlı.
// Hareket istemeyenler sahneyi hiç görmez, liste zaten aşağıda.
export default function Countdown({ list, mediaType }) {
  const items = list.slice(0, 10).reverse();
  const section = useRef(null);
  const [step, setStep] = useState(0);
  const [still] = useState(prefersStill);
  const enabled = !still && items.length === 10;

  useEffect(() => {
    if (!enabled) return;
    const el = section.current;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const total = el.offsetHeight - window.innerHeight;
      const progress = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total));
      const position = progress * 10;
      const current = Math.min(9, Math.floor(position));
      el.style.setProperty("--t", Math.min(1, position - current).toFixed(3));
      if (current !== last) {
        last = current;
        setStep(current);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <section ref={section} className="countdown" aria-label="İlk 10 geri sayım">
      <div className="countdown-scene">
        {items.map((item, i) => (
          <img
            key={item.id}
            src={imageUrl(item.backdrop_path, "w1280")}
            alt=""
            loading={i < 2 ? "eager" : "lazy"}
            className="countdown-bg"
            data-on={i === step}
          />
        ))}
        <div className="countdown-shade" />
        <div className="countdown-burst" data-on={step === 9} />

        <p className="countdown-kicker">
          İlk 10 <span className="text-los">· geri sayım</span>
        </p>

        <div className="countdown-rank" aria-hidden="true">
          {items.map((item, i) => (
            <span key={item.id} data-state={stateOf(i, step)}>
              {10 - i}
            </span>
          ))}
        </div>

        {items.map((item, i) => {
          const media = toMedia(item, mediaType);
          const active = i === step;
          return (
            <article
              key={item.id}
              className="countdown-card"
              data-state={stateOf(i, step)}
              aria-hidden={!active}
              inert={!active}
            >
              <Link
                to={`/${mediaType}/${item.id}`}
                state={{ media }}
                viewTransition
                className="countdown-poster"
                aria-label={`${media.title} sayfasını aç`}
              >
                <img src={imageUrl(item.poster_path, "w342")} alt="" />
              </Link>
              <div className="countdown-info">
                <p className="font-bold text-isik">{10 - i}. sıra</p>
                <h3 className="countdown-title">{media.title}</h3>
                <p className="text-los">
                  {[media.year, `★ ${item.vote_average.toFixed(1)}`].filter(Boolean).join(" • ")}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to={`/${mediaType}/${item.id}`}
                    state={{ media }}
                    viewTransition
                    className="btn-isik"
                  >
                    İncele
                  </Link>
                  <div className="w-40">
                    <AddButton media={media} />
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        <ol className="countdown-ticks" aria-hidden="true">
          {items.map((item, i) => (
            <li key={item.id} data-on={i <= step} />
          ))}
        </ol>
      </div>
    </section>
  );
}
