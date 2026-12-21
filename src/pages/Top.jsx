import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth, useLibrary } from "../context/contexts";
import { useTmdb } from "../hooks/useTmdb";
import { imageUrl, tmdbPaths, toMedia } from "../services/tmdb";
import { mediaKey } from "../services/library";
import AddButton from "../components/AddButton";
import MediaCard from "../components/MediaCard";
import TopFan from "../components/TopFan";
import { ErrorMessage } from "../components/Feedback";

const TYPES = { movie: "Filmler", tv: "Diziler" };

function Row({ item, rank, mediaType, watched }) {
  const ref = useRef(null);
  const media = toMedia(item, mediaType);

  useEffect(() => {
    const el = ref.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.dataset.seen = "";
      observer.disconnect();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <li
      ref={ref}
      className="reveal group relative overflow-hidden rounded-2xl bg-koltuk flex items-center gap-3 sm:gap-5 p-3 sm:pr-5"
      style={{ "--i": rank % 2 }}
    >
      {item.backdrop_path && (
        <img src={imageUrl(item.backdrop_path, "w780")} alt="" loading="lazy" className="row-backdrop" />
      )}
      <span className="relative w-12 sm:w-16 shrink-0 text-center font-afis font-black text-4xl sm:text-5xl text-isik">
        {rank}
      </span>
      <Link
        to={`/${mediaType}/${item.id}`}
        state={{ media }}
        viewTransition
        className="relative flex flex-1 min-w-0 items-center gap-4 rounded-lg"
      >
        <img
          src={imageUrl(item.poster_path, "w154")}
          alt=""
          loading="lazy"
          className="w-14 sm:w-16 aspect-[2/3] object-cover rounded-lg bg-cizgi shrink-0"
        />
        <span className="min-w-0">
          <span className="block font-bold leading-snug line-clamp-2 group-hover:text-isik transition-colors">
            {media.title}
          </span>
          <span className="block mt-1 text-sm text-los">
            {[media.year, `★ ${item.vote_average.toFixed(1)}`, watched && "İzledin"]
              .filter(Boolean)
              .join(" • ")}
          </span>
        </span>
      </Link>
      <div className="relative w-28 shrink-0 hidden sm:block">
        <AddButton media={media} />
      </div>
    </li>
  );
}

function WatchedCount({ count, total }) {
  return (
    <div className="max-w-md mx-auto space-y-3">
      <p className="text-lg">
        {total} yapımdan <strong className="text-isik">{count} tanesini</strong> izledin.
      </p>
      <div className="h-2 rounded-full bg-perde/15 overflow-hidden">
        <div
          className="h-full rounded-full bg-isik transition-[width] duration-1000 ease-out"
          style={{ width: `${(count / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default function Top() {
  const [searchParams, setSearchParams] = useSearchParams();
  const type = searchParams.get("tip") === "tv" ? "tv" : "movie";
  const { user } = useAuth();
  const { items, loading: libraryLoading } = useLibrary();

  // TMDB sayfa başına 20 sonuç verir
  const pages = [
    useTmdb(tmdbPaths.top(type, 1)),
    useTmdb(tmdbPaths.top(type, 2)),
    useTmdb(tmdbPaths.top(type, 3)),
    useTmdb(tmdbPaths.top(type, 4)),
    useTmdb(tmdbPaths.top(type, 5)),
  ];
  const loading = pages.some((page) => page.loading);
  const failed = pages.filter((page) => page.error);
  const list = loading || failed.length > 0 ? [] : pages.flatMap((page) => page.data.results);

  const watchedKeys = new Set(
    items.filter((item) => item.status === "İzlendi").map(mediaKey),
  );
  const isWatched = (item) => watchedKeys.has(mediaKey({ media_type: type, id: item.id }));
  const [active, setActive] = useState(0);

  return (
    <>
      <section className="relative overflow-hidden min-h-[56svh] flex items-end">
        {list.slice(0, 10).map((item, i) => (
          <img
            key={item.id}
            src={imageUrl(item.backdrop_path, "w1280")}
            alt=""
            loading={i ? "lazy" : "eager"}
            className="fan-backdrop"
            data-on={i === active}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-salon via-salon/70 to-salon/30" />
        <div className="wrap rise relative pt-32 pb-10 text-center space-y-6">
          <h1 className="text-8xl sm:text-[10rem]">
            Top <span className="text-isik">100</span>
          </h1>
          {list.length >= 10 && (
            <TopFan key={type} list={list} mediaType={type} active={active} onActive={setActive} />
          )}
          {list.length > 0 && user && !libraryLoading ? (
            <WatchedCount count={list.filter(isWatched).length} total={list.length} />
          ) : (
            <p className="text-lg text-perde/85">
              Tüm zamanların en yüksek puanlı {type === "movie" ? "filmleri" : "dizileri"}. Kaçını izledin?
            </p>
          )}
          <div className="flex justify-center gap-2">
            {Object.entries(TYPES).map(([key, label]) => (
              <button
                key={key}
                onClick={() => {
                  setActive(0);
                  setSearchParams(key === "tv" ? { tip: "tv" } : {}, {
                    replace: true,
                    preventScrollReset: true,
                  });
                }}
                aria-pressed={type === key}
                className={type === key ? "chip-on" : "chip-off bg-salon/60"}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="wrap pt-6 pb-16 space-y-14">
        {failed.length > 0 && !loading && (
          <ErrorMessage onRetry={() => failed.forEach((page) => page.retry())}>
            Liste yüklenemedi.
          </ErrorMessage>
        )}
        {loading && (
          <div role="status" aria-label="Yükleniyor" className="grid lg:grid-cols-2 gap-3">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="skeleton h-28 rounded-2xl" />
            ))}
          </div>
        )}
        {list.length > 0 && (
          <div key={type} className="space-y-14">
            <ol className="podium grid grid-cols-3 gap-3 sm:gap-8 max-w-4xl mx-auto items-end">
              {list.slice(0, 3).map((item, i) => (
                <li key={item.id} className="min-w-0">
                  <p aria-label={`${i + 1}. sıra`} className="font-afis font-black text-center text-6xl sm:text-8xl leading-none text-isik mb-3">
                    {i + 1}
                  </p>
                  <MediaCard media={toMedia(item, type)} index={i}>
                    <AddButton media={toMedia(item, type)} />
                  </MediaCard>
                </li>
              ))}
            </ol>
            <ol start={4} className="grid lg:grid-cols-2 gap-3">
              {list.slice(3).map((item, i) => (
                <Row
                  key={item.id}
                  item={item}
                  rank={i + 4}
                  mediaType={type}
                  watched={isWatched(item)}
                />
              ))}
            </ol>
            <p className="text-center text-sm text-los">
              Sıralama TMDB kullanıcı puanlarına göredir; yalnızca çok oy almış yapımlar listeye girer.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
