import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useLibrary } from "../context/contexts";
import { STATUSES } from "../services/library";
import RandomPick from "../components/social/RandomPick";
import EpisodeProgress from "../components/EpisodeProgress";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import PosterWall from "../components/PosterWall";
import StarRating from "../components/StarRating";
import StatusSelect from "../components/StatusSelect";
import { ErrorMessage, SkeletonGrid } from "../components/Feedback";

const addedTime = (item) => item.addedAt?.toMillis?.() ?? 0;

const SORTS = {
  newest: { label: "Son eklenen", compare: (a, b) => addedTime(b) - addedTime(a) },
  rating: { label: "En yüksek puan", compare: (a, b) => (b.rating || 0) - (a.rating || 0) },
  title: { label: "İsim (A-Z)", compare: (a, b) => a.title.localeCompare(b.title, "tr") },
  year: { label: "Yapım yılı", compare: (a, b) => (b.year || "").localeCompare(a.year || "") },
};

const statusOf = (item) => item.status || STATUSES[0];
const selectClass = "field text-sm py-2 px-3";

export default function Library() {
  const { user } = useAuth();
  const { items, loading, error, update, remove } = useLibrary();
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("newest");
  const [text, setText] = useState("");

  if (loading) {
    return (
      <div className="wrap pt-32 pb-16">
        <SkeletonGrid />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative min-h-[80svh] flex flex-col items-center justify-center gap-8 text-center px-4 overflow-hidden">
        <PosterWall />
        <h1 className="relative text-5xl sm:text-7xl max-w-3xl">Kütüphanene erişmek için giriş yap</h1>
        <Link
          to="/login"
          className="btn-isik relative"
        >
          Giriş Yap
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wrap pt-32">
        <ErrorMessage onRetry={() => window.location.reload()}>
          Kütüphanen yüklenemedi. Biraz sonra tekrar dene.
        </ErrorMessage>
      </div>
    );
  }

  const rated = items.filter((item) => item.rating > 0);
  const stats = [
    { label: "İçerik", value: items.length },
    { label: "İzlendi", value: items.filter((item) => statusOf(item) === "İzlendi").length },
    {
      label: "Ortalama puan (10)",
      value: rated.length
        ? (rated.reduce((sum, item) => sum + item.rating, 0) / rated.length).toFixed(1)
        : "–",
    },
  ];

  const search = text.trim().toLocaleLowerCase("tr");
  const visible = items
    .filter(
      (item) =>
        (!status || statusOf(item) === status) &&
        (!type || item.media_type === type) &&
        item.title.toLocaleLowerCase("tr").includes(search),
    )
    .sort(SORTS[sort].compare);

  return (
    <div className="wrap pt-32 pb-16 space-y-8">
      <div className="rise flex flex-wrap justify-between items-end gap-6">
        <div className="space-y-4">
          <h1 className="text-6xl sm:text-8xl">Kütüphanem</h1>
          <RandomPick
            items={items.filter((i) => statusOf(i) === "İzlenecek")}
            label="🎲 İzleneceklerden rastgele seç"
          />
        </div>
        <dl className="flex gap-8">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm text-los">{label}</dt>
              <dd className="font-afis text-4xl font-extrabold text-isik">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-24 bg-koltuk rounded-2xl">
          <div className="text-6xl mb-4">🍿</div>
          <h2 className="text-4xl mb-3">Kütüphanen çok ıssız</h2>
          <p className="text-los mb-6">Henüz listene hiçbir şey eklememişsin.</p>
          <Link
            to="/search"
            className="btn-isik"
          >
            Hemen bir şeyler keşfet!
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {["", ...STATUSES].map((option) => (
                <button
                  key={option}
                  onClick={() => setStatus(option)}
                  aria-pressed={status === option}
                  className={status === option ? "chip-on" : "chip-off"}
                >
                  {option || "Tümü"} (
                  {option
                    ? items.filter((item) => statusOf(item) === option).length
                    : items.length}
                  )
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <input
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Kütüphanende ara"
                aria-label="Kütüphanende ara"
                className={`${selectClass} flex-1 min-w-[180px]`}
              />
              <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Tür" className={selectClass}>
                <option value="">Film ve dizi</option>
                <option value="movie">Film</option>
                <option value="tv">Dizi</option>
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sıralama" className={selectClass}>
                {Object.entries(SORTS).map(([key, { label }]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="text-center text-los py-12">Bu filtrelere uyan içerik yok.</p>
          ) : (
            <MediaGrid>
              {visible.map((item, i) => (
                <MediaCard key={item.docId} media={item} index={i}>
                  {item.personalNote && (
                    <p className="text-xs text-los italic line-clamp-2">
                      {item.personalNote}
                    </p>
                  )}
                  {item.progress && <EpisodeProgress progress={item.progress} />}
                  <StatusSelect
                    value={item.status}
                    onChange={(value) => update(item, { status: value })}
                  />
                  <StarRating
                    compact
                    value={item.rating}
                    onChange={(rating) => update(item, { rating })}
                  />
                  <button
                    onClick={() => remove(item)}
                    aria-label={`${item.title} içeriğini listeden kaldır`}
                    className="absolute !mt-0 top-2 right-2 bg-salon/80 hover:bg-kadife text-perde w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-lg"
                  >
                    ✕
                  </button>
                </MediaCard>
              ))}
            </MediaGrid>
          )}
        </>
      )}
    </div>
  );
}
