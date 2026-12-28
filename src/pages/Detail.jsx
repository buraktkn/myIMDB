import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useLibrary } from "../context/contexts";
import { useTmdb } from "../hooks/useTmdb";
import { ageRating, imageUrl, REGION, tmdbPaths, toMedia } from "../services/tmdb";
import AddButton from "../components/AddButton";
import EpisodeTracker from "../components/EpisodeTracker";
import MediaCard, { MediaGrid } from "../components/MediaCard";
import Poster from "../components/Poster";
import ScoreRing from "../components/ScoreRing";
import StarRating from "../components/StarRating";
import StatusSelect from "../components/StatusSelect";
import Trailer from "../components/Trailer";
import WatchProviders from "../components/WatchProviders";
import { ErrorMessage } from "../components/Feedback";
import NotFound from "./NotFound";
import { CommunityScore, MediaActions, MediaReviews } from "../components/social/MediaSocial";
import { useMediaLogs } from "../hooks/useMediaLogs";

function NoteEditor({ item, onSave }) {
  const saved = item.personalNote || "";
  const [note, setNote] = useState(saved);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(note.trim());
    setSaving(false);
  };

  return (
    <div className="space-y-2">
      <label htmlFor="not" className="text-sm font-bold">Kişisel notum</label>
      <textarea
        id="not"
        rows={3}
        maxLength={2000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Ne düşündün?"
        className="field !bg-salon/60 w-full p-3 text-sm"
      />
      <button
        onClick={handleSave}
        disabled={saving || note.trim() === saved}
        className="btn-cam !px-5 !py-2 text-sm"
      >
        {saving ? "Kaydediliyor..." : "Notu Kaydet"}
      </button>
    </div>
  );
}

export default function Detail({ mediaType }) {
  const { id } = useParams();
  const validId = /^\d+$/.test(id);
  const { find, update, remove } = useLibrary();
  const { data, error, loading, retry } = useTmdb(
    validId ? tmdbPaths.details(mediaType, id) : null,
  );

  // Karttan gelindiyse afiş ve başlık, detaylar yüklenmeden hemen görünür
  const preview = useLocation().state?.media;

  const logsState = useMediaLogs(validId ? { media_type: mediaType, id: Number(id) } : null);
  const logs = logsState.data ?? [];

  if (!validId || error?.response?.status === 404) return <NotFound />;

  const media = data ? toMedia(data, mediaType) : preview;
  const item = media && find(media);
  const cast = data?.credits?.cast?.slice(0, 10) ?? [];
  const videos = (data?.videos?.results ?? []).filter((v) => v.site === "YouTube");
  const trailer = videos.find((v) => v.type === "Trailer") ?? videos[0];
  const similar = (data?.recommendations?.results ?? [])
    .filter((entry) => entry.poster_path)
    .slice(0, 5);
  const directors =
    (mediaType === "movie"
      ? data?.credits?.crew?.filter((c) => c.job === "Director")
      : data?.created_by) ?? [];

  const facts = [
    mediaType === "movie" ? "Film" : "Dizi",
    media?.year,
    data && ageRating(data),
    data?.runtime ? `${data.runtime} dk` : null,
    data?.number_of_seasons ? `${data.number_of_seasons} sezon` : null,
  ].filter(Boolean);

  return (
    <div className="relative overflow-clip">
      {data?.backdrop_path && (
        <div data-active="true" className="backdrop absolute inset-x-0 top-0 h-[85svh]">
          <img
            src={imageUrl(data.backdrop_path, "w1280")}
            alt=""
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-salon/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-salon via-salon/60 to-transparent" />
        </div>
      )}

      <div className="wrap relative pt-28 sm:pt-40 pb-16 space-y-20">
        <div className="grid md:grid-cols-[300px_1fr] gap-8 md:gap-12">
          <div className="max-w-[300px] w-full mx-auto space-y-4">
            <div
              className="rounded-2xl overflow-hidden shadow-2xl"
              style={{ viewTransitionName: "poster" }}
            >
              {media ? (
                <Poster path={media.poster_path} title={media.title} eager />
              ) : (
                <div className="skeleton aspect-[2/3]" />
              )}
            </div>
            {media && !item && <AddButton media={media} />}
            {media && (
              <MediaActions media={media} logs={logs} onLogged={logsState.reload} />
            )}
          </div>

          <div className="space-y-6 min-w-0">
            {media && (
              <div className="space-y-3">
                <h1 className="text-5xl sm:text-7xl">{media.title}</h1>
                <p className="text-perde/80 font-semibold">{facts.join(" • ")}</p>
              </div>
            )}

            {loading && (
              <div className="space-y-3" role="status" aria-label="Yükleniyor">
                <div className="skeleton h-4 rounded" />
                <div className="skeleton h-4 rounded w-5/6" />
                <div className="skeleton h-4 rounded w-2/3" />
              </div>
            )}
            {error && <ErrorMessage onRetry={retry}>Detaylar yüklenemedi.</ErrorMessage>}

            {data && (
              <div className="rise space-y-6">
                <div className="flex flex-wrap items-center gap-4">
                  {data.vote_count > 0 && <ScoreRing score={data.vote_average} />}
                  <CommunityScore logs={logs} />
                  {trailer && <Trailer videoKey={trailer.key} title={media.title} />}
                </div>
                {data.genres?.length > 0 && (
                  <p className="text-isik font-semibold">
                    {data.genres.map((genre) => genre.name).join(", ")}
                  </p>
                )}
                <p className="leading-relaxed max-w-2xl text-perde/90">
                  {data.overview || "Bu içerik için Türkçe özet bulunmuyor."}
                </p>
                {directors.length > 0 && (
                  <p className="text-sm">
                    <span className="text-los">
                      {mediaType === "movie" ? "Yönetmen: " : "Yaratıcı: "}
                    </span>
                    {directors.map((d, i) => (
                      <span key={d.id}>
                        {i > 0 && ", "}
                        <Link to={`/kisi/${d.id}?rol=yonetmen`} className="font-bold underline decoration-isik/50 underline-offset-4 hover:text-isik">
                          {d.name}
                        </Link>
                      </span>
                    ))}
                  </p>
                )}
                <WatchProviders region={data["watch/providers"]?.results?.[REGION]} />
              </div>
            )}

            {item && (
              <div className="bg-koltuk/80 backdrop-blur rounded-2xl p-5 space-y-5">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-40">
                    <StatusSelect
                      value={item.status}
                      onChange={(status) => update(item, { status })}
                    />
                  </div>
                  <StarRating
                    value={item.rating}
                    onChange={(rating) => update(item, { rating })}
                  />
                  <button
                    onClick={() => remove(item)}
                    className="ml-auto text-xs font-bold text-los hover:text-perde transition"
                  >
                    Listeden Kaldır
                  </button>
                </div>
                <NoteEditor
                  key={item.docId}
                  item={item}
                  onSave={(personalNote) => update(item, { personalNote })}
                />
              </div>
            )}
          </div>
        </div>

        {mediaType === "tv" && data && item && (
          <EpisodeTracker
            key={item.docId}
            show={data}
            item={item}
            onUpdate={(changes) => update(item, changes)}
          />
        )}

        {data && <MediaReviews logs={logs} />}

        {cast.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-4xl sm:text-5xl">Oyuncular</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-6">
              {cast.map((person) => (
                <Link
                  key={person.credit_id}
                  to={`/kisi/${person.id}?rol=oyuncu`}
                  className="group flex items-center gap-3 min-w-0"
                >
                  {person.profile_path ? (
                    <img
                      src={imageUrl(person.profile_path, "w185")}
                      alt=""
                      loading="lazy"
                      className="w-16 h-16 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-cizgi shrink-0" />
                  )}
                  <div className="min-w-0 text-sm">
                    <p className="font-bold truncate group-hover:text-isik">{person.name}</p>
                    <p className="text-los truncate">{person.character}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {similar.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-4xl sm:text-5xl">Bunları da sevebilirsin</h2>
            <MediaGrid>
              {similar.map((entry, i) => (
                <MediaCard key={entry.id} media={toMedia(entry, entry.media_type ?? mediaType)} index={i} morph={false} />
              ))}
            </MediaGrid>
          </section>
        )}
      </div>
    </div>
  );
}
