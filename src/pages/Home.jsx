import { Link } from "react-router-dom";
import { useLibrary } from "../context/contexts";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths, toMedia } from "../services/tmdb";
import AddButton from "../components/AddButton";
import ForYou from "../components/ForYou";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import EpisodeProgress from "../components/EpisodeProgress";
import PosterWall from "../components/PosterWall";
import Curtain from "../components/Curtain";
import Showcase from "../components/Showcase";
import Universe from "../components/Universe";
import TopTen from "../components/TopTen";
import { ErrorMessage, SkeletonGrid } from "../components/Feedback";

function Trending({ title, mediaType }) {
  const { data, error, loading, retry } = useTmdb(tmdbPaths.trending(mediaType));

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-4xl sm:text-5xl">{title}</h2>
        <Link to={`/search?tip=${mediaType}`} className="text-sm font-bold text-isik hover:underline underline-offset-4 whitespace-nowrap">
          Daha fazlası
        </Link>
      </div>
      {loading && <SkeletonGrid />}
      {error && <ErrorMessage onRetry={retry}>İçerikler yüklenemedi.</ErrorMessage>}
      {data && (
        <MediaGrid>
          {data.results.slice(0, 10).map((item, i) => {
            const media = toMedia(item, mediaType);
            return (
              <MediaCard key={media.id} media={media} index={i}>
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
  const { items, loading: libraryLoading } = useLibrary();
  const { data, loading } = useTmdb(tmdbPaths.trending("all"));
  const watching = items.filter((item) => item.status === "İzleniyor");
  const featured = (data?.results ?? [])
    .filter((item) => item.backdrop_path && item.media_type !== "person")
    .slice(0, 6);

  return (
    <>
      <Curtain />
      {loading && <div className="min-h-[100svh]" />}
      {featured.length > 0 && (
        <Universe>
          <Showcase items={featured} />
        </Universe>
      )}

      <div className="wrap py-16 space-y-20">
        {watching.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-4xl sm:text-5xl">İzlemeye devam et</h2>
            <MediaGrid>
              {watching.slice(0, 5).map((item, i) => (
                <MediaCard key={item.docId} media={item} index={i}>
                  {item.progress && <EpisodeProgress progress={item.progress} />}
                </MediaCard>
              ))}
            </MediaGrid>
          </section>
        )}

        {!libraryLoading && items.length > 0 && <ForYou items={items} />}

        <Trending title="Bu hafta trend filmler" mediaType="movie" />
        <TopTen />
        <Trending title="Bu hafta trend diziler" mediaType="tv" />
      </div>

      <section className="relative overflow-hidden py-28">
        <PosterWall />
        <div className="wrap relative text-center space-y-6">
          <h2 className="text-5xl sm:text-7xl">Ne izlediğini unutma</h2>
          <p className="text-perde/85 max-w-lg mx-auto">
            Beğendiklerini kütüphanene ekle, puanla ve notlarını sakla.
          </p>
          <Link to="/library" className="btn-isik">
            Kütüphaneme Git
          </Link>
        </div>
      </section>
    </>
  );
}
