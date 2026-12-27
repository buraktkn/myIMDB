import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths, toMedia } from "../services/tmdb";
import { mediaKey } from "../services/library";
import AddButton from "../components/AddButton";
import DiscoverFilters from "../components/DiscoverFilters";
import PersonCredits from "../components/PersonCredits";
import { creditIds, SORTS } from "../services/discover";
import { smartSearch } from "../services/searchRank";
import { useAsync } from "../hooks/useAsync";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import PosterWall from "../components/PosterWall";
import { ErrorMessage, SkeletonGrid } from "../components/Feedback";

const TYPES = { movie: "Filmler", tv: "Diziler" };

// Adreste kişiler "id~ad|id~ad" olarak tutulur
const readPeople = (value) =>
  (value ?? "")
    .split("|")
    .map((part) => {
      const [id, ...name] = part.split("~");
      return { id: Number(id), name: name.join("~") };
    })
    .filter((p) => p.id > 0);
const writePeople = (people) => people.map((p) => `${p.id}~${p.name}`).join("|");

// Tek bir sonuç sayfası; "Daha fazla" her basışta altına bir tane daha ekler.
// Arama sonuçları: ilk sayfa yeniden sıralanır, sonra TMDB'nin 3. sayfasından devam edilir
function SearchResults({ query }) {
  const { data, error, loading, reload } = useAsync(() => smartSearch(query), [query]);
  const [extra, setExtra] = useState(0);

  if (loading) return <SkeletonGrid />;
  if (error) {
    return (
      <ErrorMessage onRetry={reload}>
        Sonuçlar yüklenemedi. Bağlantını kontrol edip tekrar dene.
      </ErrorMessage>
    );
  }
  const shown = new Set(data.results.map((r) => r.id));
  return (
    <div className="space-y-8">
      {data.results.length === 0 && (
        <p className="text-center text-los py-16 text-lg">"{query}" için bir sonuç bulunamadı.</p>
      )}
      <MediaGrid>
        {data.results.map((item, i) => {
          const media = toMedia(item);
          return (
            <MediaCard key={mediaKey(media)} media={media} index={i}>
              <AddButton media={media} />
            </MediaCard>
          );
        })}
      </MediaGrid>
      {Array.from({ length: extra }, (_, i) => (
        <ResultsPage
          key={i}
          page={i + 3}
          exclude={shown}
          getPath={(page) => tmdbPaths.search(query, page)}
          emptyText=""
          onMore={i + 1 === extra ? () => setExtra(extra + 1) : undefined}
        />
      ))}
      {extra === 0 && data.totalPages > 2 && (
        <div className="text-center pt-4">
          <button onClick={() => setExtra(1)} className="btn-cam">Daha Fazla Göster</button>
        </div>
      )}
    </div>
  );
}

function ResultsPage({ getPath, page, mediaType, emptyText, onMore, allow, exclude }) {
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
    .filter((item) => !allow || allow.has(item.id))
    .filter((item) => !exclude || !exclude.has(item.id))
    .map((item) => toMedia(item, mediaType));
  const hasMore = page < data.total_pages;

  return (
    <>
      {emptyText && results.length === 0 && (!hasMore || allow) && page === 1 && (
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
  const castParam = searchParams.get("oyuncu");
  const crewParam = searchParams.get("yonetmen");
  const yearFrom = searchParams.get("yil1") ?? "";
  const yearTo = searchParams.get("yil2") ?? "";
  const minRating = searchParams.get("puan") ?? "";
  const lang = searchParams.get("dil") ?? "";
  const sort = searchParams.get("sirala") ?? "";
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
    if ("cast" in changes) params.oyuncu = writePeople(changes.cast);
    if ("crew" in changes) params.yonetmen = writePeople(changes.crew);
    if ("yearFrom" in changes) params.yil1 = changes.yearFrom;
    if ("yearTo" in changes) params.yil2 = changes.yearTo;
    if ("minRating" in changes) params.puan = changes.minRating;
    if ("lang" in changes) params.dil = changes.lang;
    browse(params);
  };

  const cast = readPeople(castParam);
  const crew = readPeople(crewParam);
  const extra = { cast, crew, yearFrom, yearTo, minRating, lang, sort };
  const filters = {
    genre,
    age,
    platforms,
    cast: cast.map((p) => p.id),
    crew: crew.map((p) => p.id),
    yearFrom,
    yearTo,
    minRating,
    lang,
    sort,
  };
  const hasPeople = cast.length + crew.length > 0;
  // Dizilerde kişiye göre süzme kişinin yapım listesinden yapılır
  const byCredits = type === "tv" && hasPeople;
  // Filmde "ekip" araması yapımcılığı da kapsar; yalnız yönettiklerini bırak
  const directed = useAsync(
    async () => {
      if (type !== "movie" || !crew.length) return null;
      const groups = await Promise.all(crew.map((p) => creditIds("movie", p, "crew")));
      return groups.map((g) => new Set(g.map((m) => m.id)));
    },
    [type, crewParam],
  );
  const allow = directed.data
    ? new Set([...directed.data[0]].filter((id) => directed.data.every((s) => s.has(id))))
    : null;
  const names = [...cast, ...crew].map((p) => p.name);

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
            <SearchResults key={query} query={query} />
          </>
        ) : (
          <>
            <div className="space-y-4">
              <div className="flex gap-2">
                {Object.entries(TYPES).map(([key, label]) => (
                  <button
                    key={key}
                    // Tür ve yaş sınıfları film ve dizide farklı
                    onClick={() => browse({ tip: key, tur: "", yas: "", platform: "" })}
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
                extra={extra}
                onChange={changeFilters}
              />
            </div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-4xl sm:text-5xl">
                {names.length ? `${names.join(" + ")}: ` : genreName ? `${genreName}: ` : ""}
                {SORTS.find((o) => o.value === sort)?.title ?? "popüler"}{" "}
                {type === "movie" ? "filmler" : "diziler"}
              </h2>
              <label className="flex items-center gap-2 text-sm text-los">
                Sırala
                <select
                  value={sort}
                  onChange={(e) => browse({ sirala: e.target.value })}
                  className="field px-3 py-2 text-perde"
                >
                  {SORTS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
            </div>
            {byCredits && (age || platforms.length > 0) && (
              <p className="text-sm text-los -mt-4">
                Dizilerde kişi seçiliyken platform ve yaş filtresi uygulanamıyor.
              </p>
            )}
            {byCredits ? (
              <PersonCredits type={type} cast={cast} crew={crew} filters={filters} />
            ) : type === "movie" && crew.length && !allow ? (
              <SkeletonGrid />
            ) : (
              <Results
                key={tmdbPaths.discover(type, filters)}
                mediaType={type}
                allow={allow}
                getPath={(page) => tmdbPaths.discover(type, filters, page)}
                emptyText="Bu filtrelere uyan içerik bulunamadı."
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
