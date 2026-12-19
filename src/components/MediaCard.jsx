import { useEffect, useRef, useState } from "react";
import { Link, useViewTransitionState } from "react-router-dom";
import Poster from "./Poster";

export function MediaGrid({ children }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-8 sm:gap-x-6">
      {children}
    </div>
  );
}

const handleTilt = (event) => {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const box = el.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
  el.style.setProperty("--ry", `${(x - 0.5) * 14}deg`);
  el.style.setProperty("--mx", `${x * 100}%`);
  el.style.setProperty("--my", `${y * 100}%`);
};

const resetTilt = (event) => {
  event.currentTarget.style.removeProperty("--rx");
  event.currentTarget.style.removeProperty("--ry");
};

// children: kartın altındaki işlemler (ekle butonu, puan vb.)
// morph: tıklanınca afişin detay sayfasındaki afişe dönüşmesi
// index: aynı satırdaki kartların sırayla belirmesi için
export default function MediaCard({ media, index = 0, morph = true, children }) {
  const ref = useRef(null);
  const to = `/${media.media_type}/${media.id}`;
  const transitioning = useViewTransitionState(to);
  // Aynı içerik sayfada iki kez olabilir; sadece tıklanan afiş büyümeli
  const [clicked, setClicked] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.seen = "";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -5% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { id, media_type, title, poster_path, year } = media;

  return (
    <article
      ref={ref}
      className="reveal relative flex flex-col min-w-0"
      style={{ "--i": index % 5 }}
    >
      <Link
        to={to}
        state={{ media: { id, media_type, title, poster_path, year } }}
        viewTransition
        onClick={() => setClicked(true)}
        className="group flex-1 rounded-xl"
      >
        <div
          className="tilt rounded-xl overflow-hidden"
          onPointerMove={handleTilt}
          onPointerLeave={resetTilt}
          style={
            morph && transitioning && clicked ? { viewTransitionName: "poster" } : undefined
          }
        >
          <Poster path={poster_path} title={title} />
        </div>
        <h3
          className="mt-4 font-bold text-sm line-clamp-2 leading-snug group-hover:text-isik transition-colors"
          title={title}
        >
          {title}
        </h3>
        <p className="text-xs text-los mt-1 font-medium">
          {[year, media_type === "movie" ? "Film" : "Dizi"]
            .filter(Boolean)
            .join(" • ")}
        </p>
      </Link>
      {children && <div className="mt-3 space-y-3">{children}</div>}
    </article>
  );
}
