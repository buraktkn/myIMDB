import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTmdb } from "../hooks/useTmdb";
import { createPosterGlobe } from "../lib/posterGlobe";
import { imageUrl, tmdbPaths, toMedia } from "../services/tmdb";

const MAX_POSTERS = 40;

const canPlay = () =>
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  Boolean(window.WebGLRenderingContext);

const unique = (list) => [...new Map(list.map((item) => [item.id, item])).values()];

// Giriş sahnesi: trend afişlerden dönen küre. Kaydırdıkça kamera kürenin içine dalar
// ve arkadaki vitrin (children) ortaya çıkar. Hareket istemeyenler doğrudan vitrini görür.
export default function Universe({ children }) {
  const [enabled, setEnabled] = useState(canPlay);
  const movies = useTmdb(enabled ? tmdbPaths.trending("movie") : null).data;
  const shows = useTmdb(enabled ? tmdbPaths.trending("tv") : null).data;
  const section = useRef(null);
  const canvas = useRef(null);
  const globe = useRef(null);
  const press = useRef(null);
  const [inside, setInside] = useState(false);
  const [hovered, setHovered] = useState(null);
  const title = hovered?.title;
  const navigate = useNavigate();

  const loaded = Boolean(movies && shows);
  const items = loaded
    ? unique([
        ...movies.results.map((item) => toMedia(item, "movie")),
        ...shows.results.map((item) => toMedia(item, "tv")),
      ])
        .filter((media) => media.poster_path)
        .slice(0, MAX_POSTERS)
    : [];
  const key = items.map((media) => media.id).join();

  useEffect(() => {
    if (!enabled || !key) return;
    const el = section.current;
    const scene = createPosterGlobe(
      canvas.current,
      items.map((media) => imageUrl(media.poster_path, "w185")),
      document.querySelector(".curtain") ? 1 : 0, // önce perde açılsın
    );
    const giveUp = () => setEnabled(false);
    if (!scene) {
      const timer = setTimeout(giveUp);
      return () => clearTimeout(timer);
    }
    globe.current = scene;

    let onScreen = true;
    let drawable = false;
    const update = () => {
      const progress = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight - window.innerHeight)));
      el.style.setProperty("--dive", progress.toFixed(4));
      scene.setProgress(progress);
      setInside(progress > 0.75);
      if (drawable && onScreen && progress < 1) scene.start();
      else scene.stop();
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    scene.ready.then((ok) => {
      if (globe.current !== scene) return;
      if (!ok) return giveUp();
      drawable = true;
      update();
    });

    return () => {
      globe.current = null;
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      scene.destroy();
    };
    // Afiş listesi değişmedikçe sahne yeniden kurulmaz
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key]);

  if (!enabled)
    return (
      <>
        <h1 className="sr-only">Bu akşam ne izlesek?</h1>
        {children}
      </>
    );

  const point = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    return [
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    ];
  };
  const handleMove = (event) => {
    if (!globe.current) return;
    const [x, y] = point(event);
    if (press.current) {
      globe.current.drag(event.clientX - press.current.lastX);
      press.current.lastX = event.clientX;
    }
    if (event.pointerType !== "mouse") return;
    globe.current.setPointer(x, -y);
    setHovered(items[globe.current.pick(x, y)] ?? null);
  };
  const handleDown = (event) => {
    press.current = { x: event.clientX, y: event.clientY, lastX: event.clientX };
  };
  const handleUp = (event) => {
    const start = press.current;
    press.current = null;
    if (!start || !globe.current) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
    // Farede etiketi görünen afiş, dokunmada parmağın altındaki afiş açılır
    const media = hovered ?? items[globe.current.pick(...point(event))];
    if (media) navigate(`/${media.media_type}/${media.id}`, { state: { media }, viewTransition: true });
  };
  const release = () => {
    press.current = null;
    globe.current?.setPointer(0, 0);
    globe.current?.pick(9, 9); // ekran dışı: seçimi bırak
    setHovered(null);
  };
  const enter = () =>
    window.scrollTo({ top: section.current.offsetTop + section.current.offsetHeight - window.innerHeight, behavior: "smooth" });

  return (
    <section ref={section} aria-label="Giriş" className="universe">
      <div className="sticky top-0">
        <div inert={!inside}>{children}</div>
        <div
          className={`universe-scene ${inside ? "pointer-events-none" : ""} ${title ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}`}
          inert={inside}
          onPointerMove={handleMove}
          onPointerDown={handleDown}
          onPointerUp={handleUp}
          onPointerLeave={release}
          onPointerCancel={release}
        >
          <div className="universe-sky" />
          <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 w-full h-full" />
          <div className="universe-copy wrap pointer-events-none">
            <h1 className="universe-title">
              <span>Bu akşam</span>
              <span>
                ne <span className="text-isik">izlesek?</span>
              </span>
            </h1>
            <div className="universe-actions">
              <button onClick={enter} className="btn-isik pointer-events-auto">
                İçine dal
              </button>
              <p aria-live="off" className="text-sm text-perde/85 min-h-5">
                {title || "Afişe dokun, sayfasına git."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
