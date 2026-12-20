import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths, toMedia } from "../services/tmdb";
import { mediaKey } from "../services/library";
import AddButton from "../components/AddButton";
import DiscoverFilters from "../components/DiscoverFilters";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import PosterWall from "../components/PosterWall";
import { ErrorMessage, SkeletonGrid } from "../components/Feedback";

const TYPES = { movie: "Filmler", tv: "Diziler" };

// Tek bir sonuç sayfası; "Daha fazla" her basışta altına bir tane daha ekler.
function ResultsPage({ getPath, page, mediaType, emptyText, onMore }) {
  const { data, error, loading, retry } = useTmdb(getPath(page));

  if (loading) return <SkeletonGrid />;
  if (error) {
    return (
      <ErrorMessage onRetry={retry}>
        Sonuçlar yüklenemedi. Bağlantını kontrol edip tekrar dene.
      </ErrorMessage>
    );
  }

  const results = data.results
    .filter((item) => item.poster_path && item.media_type !== "person")
    .map((item) => toMedia(item, mediaType));
  const hasMore = page < data.total_pages;

  return (
    <>
      {results.length === 0 && !hasMore && page === 1 && (
        <p className="text-center text-los py-16 text-lg">{emptyText}</p>
      )}
      <MediaGrid>
        {results.map((media, i) => (
          <MediaCard key={mediaKey(media)} media={media} index={i}>
            <AddButton media={media} />
          </MediaCard>
        ))}
      </MediaGrid>
      {onMore && hasMore && (
        <div className="text-center pt-4">
          <button onClick={onMore} className="btn-cam">
            Daha Fazla Göster
          </button>
        </div>
      )}
    </>
  );
}

function Results(props) {
  const [pages, setPages] = useState(1);
  return (
    <div className="space-y-8">
      {Array.from({ length: pages }, (_, i) => (
        <ResultsPage
          key={i}
          {...props}
          page={i + 1}
          onMore={i + 1 === pages ? () => setPages(pages + 1) : undefined}
        />
      ))}
    </div>
  );
}

export default function Search() {
  // Arama ve filtreler adreste tutulur; detaydan geri dönünce kaybolmaz.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const type = searchParams.get("tip") === "tv" ? "tv" : "movie";
  const genre = searchParams.get("tur") ?? "";
  const age = searchParams.get("yas") ?? "";
  const platforms = (searchParams.get("platform") ?? "").split(",").filter(Boolean);
  const [input, setInput] = useState(query);
  const inputRef = useRef(null);
  const location = useLocation();
  const genres = useTmdb(tmdbPaths.genres(type)).data?.genres ?? [];

  // Menüdeki büyüteç veya "/" tuşuyla gelindiyse imleç hazır olsun
  useEffect(() => {
    if (location.state?.focusSearch) inputRef.current?.focus();
  }, [location.key, location.state]);

  useEffect(() => {
    const next = input.trim();
    if (next === query) return;
    const timer = setTimeout(
      () =>
        setSearchParams(
          (current) => {
            if (next) current.set("q", next);
            else current.delete("q");
            return current;
          },
          { replace: true, preventScrollReset: true },
        ),
      500,
    );
    return () => clearTimeout(timer);
  }, [input, query, setSearchParams]);

  // Verilen filtreleri değiştirir, diğerlerini korur; boş değer filtreyi kaldırır
  const browse = (changes) => {
    setInput("");
    setSearchParams(
      (current) => {
        current.delete("q");
        Object.entries(changes).forEach(([key, value]) =>
          value ? current.set(key, value) : current.delete(key),
        );
        return current;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  const changeFilters = (changes) => {
    const params = {};
    if ("age" in changes) params.yas = changes.age;
    if ("platforms" in changes) params.platform = changes.platforms.join(",");
    browse(params);
  };

  const filters = { genre, age, platforms };

  const genreName = genres.find((g) => String(g.id) === genre)?.name;

  return (
    <>
      <section
        className={`relative flex items-center overflow-hidden transition-[min-height] duration-700 ease-out ${
          query ? "min-h-[300px]" : "min-h-[46svh]"
        }`}
      >
        <PosterWall />
        <div className="wrap relative pt-24 pb-10 text-center">
          <div className="rise space-y-6">
            <h1 className={query ? "text-5xl" : "text-6xl sm:text-8xl"}>
              Bu akşam ne izliyoruz?
            </h1>
            <div className="max-w-2xl mx-auto">
              <input
                ref={inputRef}
                type="search"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Film veya dizi ara"
                placeholder="Film veya dizi ara"
                className="w-full px-7 py-5 rounded-full bg-salon/80 backdrop-blur-md border-2 border-perde/25 text-lg placeholder-los shadow-2xl transition duration-300 focus:outline-none focus:border-isik focus:shadow-[0_0_60px_-10px_rgb(245_185_25/0.5)]"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="wrap pb-16 pt-6 space-y-8">
        {query ? (
          <>
            <h2 className="text-3xl sm:text-4xl">"{query}" için sonuçlar</h2>
            <Results
              key={query}
              getPath={(page) => tmdbPaths.search(query, page)}
              emptyText={`"${query}" için bir sonuç bulunamadı.`}
            />
          </>
        ) : (
          <>
            <div className="space-y-4">
              <div className="flex gap-2">
                {Object.entries(TYPES).map(([key, label]) => (
                  <button
                    key={key}
                    // Tür ve yaş sınıfları film ve dizide farklı
                    onClick={() => browse({ tip: key, tur: "", yas: "" })}
                    aria-pressed={type === key}
                    className={type === key ? "chip-on" : "chip-off"}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
                {[{ id: "", name: "Tüm türler" }, ...genres].map(({ id, name }) => (
                  <button
                    key={id}
                    onClick={() => browse({ tur: String(id) })}
                    aria-pressed={genre === String(id)}
                    className={genre === String(id) ? "chip-on" : "chip-off"}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <DiscoverFilters
                type={type}
                age={age}
                platforms={platforms}
                onChange={changeFilters}
              />
            </div>
            <h2 className="text-4xl sm:text-5xl">
              {genreName ? `${genreName}: popüler ` : "Popüler "}
              {type === "movie" ? "filmler" : "diziler"}
            </h2>
            <Results
              key={tmdbPaths.discover(type, filters)}
              mediaType={type}
              getPath={(page) => tmdbPaths.discover(type, filters, page)}
              emptyText="Bu filtrelere uyan içerik bulunamadı."
            />
          </>
        )}
      </div>
    </>
  );
}
