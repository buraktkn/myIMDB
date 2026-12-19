import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useLibrary } from "../context/contexts";
import { STATUSES } from "../services/library";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import StarRating from "../components/StarRating";
import StatusSelect from "../components/StatusSelect";
import { ErrorMessage, Spinner } from "../components/Feedback";

const addedTime = (item) => item.addedAt?.toMillis?.() ?? 0;

const SORTS = {
  newest: { label: "Son eklenen", compare: (a, b) => addedTime(b) - addedTime(a) },
  rating: { label: "En yüksek puan", compare: (a, b) => (b.rating || 0) - (a.rating || 0) },
  title: { label: "İsim (A-Z)", compare: (a, b) => a.title.localeCompare(b.title, "tr") },
  year: { label: "Yapım yılı", compare: (a, b) => (b.year || "").localeCompare(a.year || "") },
};

const statusOf = (item) => item.status || STATUSES[0];
const selectClass =
  "text-sm bg-white border border-slate-200 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-yellow-500";

export default function Library() {
  const { user } = useAuth();
  const { items, loading, error, update, remove } = useLibrary();
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("newest");
  const [text, setText] = useState("");

  if (loading) return <Spinner />;

  if (!user) {
    return (
      <div className="text-center mt-20 space-y-8">
        <h1 className="text-3xl font-bold">Kütüphanene Erişmek İçin Giriş Yap</h1>
        <Link
          to="/login"
          className="inline-block px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition"
        >
          Giriş Yap
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage onRetry={() => window.location.reload()}>
        Kütüphanen yüklenemedi. Sorun sürerse Firestore kurallarını kontrol et.
      </ErrorMessage>
    );
  }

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
    <div className="space-y-8">
      <div className="flex justify-between items-end gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-bold">Kütüphanem</h1>
          <p className="text-slate-500 mt-2">Kaydettiğin tüm dizi ve filmler burada.</p>
        </div>
        <div className="text-sm font-bold text-yellow-700 bg-yellow-100 px-4 py-2 rounded-lg whitespace-nowrap">
          {items.length} İçerik
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-2xl shadow-sm border border-slate-100">
          <div className="text-6xl mb-4">🍿</div>
          <h2 className="text-xl font-bold mb-2">Kütüphanen çok ıssız</h2>
          <p className="text-slate-500 mb-6">Henüz listene hiçbir şey eklememişsin.</p>
          <Link
            to="/search"
            className="inline-block text-yellow-700 font-bold px-6 py-2 bg-yellow-50 hover:bg-yellow-100 rounded-lg transition"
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
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                    status === option
                      ? "bg-slate-900 text-white"
                      : "bg-white border border-slate-200 text-slate-700 hover:border-slate-400"
                  }`}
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
            <p className="text-center text-slate-500 py-12">Bu filtrelere uyan içerik yok.</p>
          ) : (
            <MediaGrid>
              {visible.map((item) => (
                <MediaCard key={item.docId} media={item}>
                  {item.personalNote && (
                    <p className="text-xs text-slate-600 italic line-clamp-2">
                      {item.personalNote}
                    </p>
                  )}
                  <StatusSelect
                    value={item.status}
                    onChange={(value) => update(item, { status: value })}
                  />
                  <StarRating
                    value={item.rating}
                    onChange={(rating) => update(item, { rating })}
                  />
                  <button
                    onClick={() => remove(item)}
                    aria-label={`${item.title} içeriğini listeden kaldır`}
                    className="absolute top-2 right-2 bg-slate-900/80 hover:bg-red-600 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-lg"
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
