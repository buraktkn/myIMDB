import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths, toMedia } from "../services/tmdb";
import { mediaKey } from "../services/library";
import AddButton from "../components/AddButton";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import { ErrorMessage } from "../components/Feedback";

export default function Search() {
  // Arama adreste tutulur; detaydan geri dönünce sonuçlar kaybolmaz.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const [input, setInput] = useState(query);

  const { data, error, loading, retry } = useTmdb(
    query ? tmdbPaths.search(query) : null,
  );

  useEffect(() => {
    const next = input.trim();
    if (next === query) return;
    const timer = setTimeout(
      () => setSearchParams(next ? { q: next } : {}, { replace: true }),
      500,
    );
    return () => clearTimeout(timer);
  }, [input, query, setSearchParams]);

  const results = (data?.results ?? [])
    .filter((item) => item.poster_path && item.media_type !== "person")
    .map((item) => toMedia(item));

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Ne İzlemek İstersin?</h1>
        <p className="text-slate-600">
          Milyonlarca film ve dizi arasından arama yap, kütüphanene ekle.
        </p>
        <div className="max-w-2xl mx-auto relative">
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Film veya dizi ara"
            placeholder="Örn: Breaking Bad, Interstellar..."
            className="w-full px-6 py-4 rounded-xl border border-slate-300 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 placeholder-slate-400 text-lg"
          />
        </div>
      </div>

      {loading && <p className="text-center text-slate-500">Aranıyor...</p>}
      {error && (
        <ErrorMessage onRetry={retry}>
          Arama yapılamadı. Bağlantını kontrol edip tekrar dene.
        </ErrorMessage>
      )}
      {data && results.length === 0 && (
        <p className="text-center text-slate-500 pt-10 text-lg">
          "{query}" için bir sonuç bulunamadı.
        </p>
      )}
      {results.length > 0 && (
        <MediaGrid>
          {results.map((media) => (
            <MediaCard key={mediaKey(media)} media={media}>
              <AddButton media={media} />
            </MediaCard>
          ))}
        </MediaGrid>
      )}
    </div>
  );
}
