import { useEffect, useState } from "react";
import { fetchTmdb, imageUrl, tmdbPaths, toMedia } from "../../services/tmdb";
import { mediaKey } from "../../services/library";

// Film veya dizi arayıp seçmek için; seçilenler yeniden gösterilmez.
export default function MediaPicker({ onPick, exclude = [], placeholder = "Film veya dizi ara" }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState({ q: "", results: [] });
  const taken = new Set(exclude);
  const q = text.trim();
  const active = q.length >= 2;
  const results = active && found.q === q ? found.results : [];
  const loading = active && found.q !== q;

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchTmdb(tmdbPaths.search(q), controller.signal)
        .then((data) =>
          setFound({
            q,
            results: data.results
              .filter((r) => r.poster_path && r.media_type !== "person")
              .slice(0, 8)
              .map((r) => toMedia(r)),
          }),
        )
        .catch(() => !controller.signal.aborted && setFound({ q, results: [] }));
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, active]);

  return (
    <div className="space-y-2">
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="field w-full px-4 py-3"
      />
      {loading && <p className="text-xs text-los px-1">Aranıyor...</p>}
      {results.length > 0 && (
        <ul className="max-h-72 overflow-y-auto rounded-xl border border-cizgi divide-y divide-cizgi">
          {results.map((media) => {
            const added = taken.has(mediaKey(media));
            return (
              <li key={mediaKey(media)} className="flex items-center gap-3 p-2">
                <img src={imageUrl(media.poster_path, "w92")} alt="" className="w-9 rounded" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{media.title}</p>
                  <p className="text-xs text-los">
                    {[media.year, media.media_type === "movie" ? "Film" : "Dizi"].filter(Boolean).join(" • ")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={added}
                  onClick={() => onPick(media)}
                  className="text-xs font-bold px-3 py-2 rounded-full bg-perde/10 hover:bg-isik hover:text-salon disabled:opacity-50 disabled:hover:bg-perde/10 disabled:hover:text-perde transition"
                >
                  {added ? "✓ Ekli" : "+ Ekle"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
