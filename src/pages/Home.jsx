import { Link } from "react-router-dom";
import { useLibrary } from "../context/contexts";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths, toMedia } from "../services/tmdb";
import AddButton from "../components/AddButton";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import { ErrorMessage, Spinner } from "../components/Feedback";

function Trending({ title, mediaType }) {
  const { data, error, loading, retry } = useTmdb(tmdbPaths.trending(mediaType));

  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-bold">{title}</h2>
      {loading && <Spinner />}
      {error && <ErrorMessage onRetry={retry}>İçerikler yüklenemedi.</ErrorMessage>}
      {data && (
        <MediaGrid>
          {data.results.slice(0, 10).map((item) => {
            const media = toMedia(item, mediaType);
            return (
              <MediaCard key={media.id} media={media}>
                <AddButton media={media} />
              </MediaCard>
            );
          })}
        </MediaGrid>
      )}
    </section>
  );
}

export default function Home() {
  const { items } = useLibrary();
  const watching = items.filter((item) => item.status === "İzleniyor");

  return (
    <div className="space-y-12">
      <section className="bg-slate-900 text-white rounded-2xl px-6 py-12 sm:p-14 space-y-5">
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
          Ne izlediğini unutma.
        </h1>
        <p className="text-slate-300 max-w-xl">
          Film ve dizileri keşfet, kütüphanene ekle, puanla ve notlarını sakla.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/search" className="px-6 py-3 rounded-xl font-bold bg-yellow-500 hover:bg-yellow-400 text-slate-900 transition">
            Keşfetmeye Başla
          </Link>
          <Link to="/library" className="px-6 py-3 rounded-xl font-bold bg-white/10 hover:bg-white/20 transition">
            Kütüphanem
          </Link>
        </div>
      </section>

      {watching.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-2xl font-bold">İzlemeye Devam Et</h2>
          <MediaGrid>
            {watching.slice(0, 5).map((item) => (
              <MediaCard key={item.docId} media={item} />
            ))}
          </MediaGrid>
        </section>
      )}

      <Trending title="Bu Hafta Trend Filmler" mediaType="movie" />
      <Trending title="Bu Hafta Trend Diziler" mediaType="tv" />
    </div>
  );
}
