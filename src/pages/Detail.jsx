import { useState } from "react";
import { useParams } from "react-router-dom";
import { useLibrary } from "../context/contexts";
import { useTmdb } from "../hooks/useTmdb";
import { imageUrl, tmdbPaths, toMedia } from "../services/tmdb";
import AddButton from "../components/AddButton";
import Poster from "../components/Poster";
import StarRating from "../components/StarRating";
import StatusSelect from "../components/StatusSelect";
import { ErrorMessage, Spinner } from "../components/Feedback";
import NotFound from "./NotFound";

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
        className="w-full p-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-yellow-500"
      />
      <button
        onClick={handleSave}
        disabled={saving || note.trim() === saved}
        className="px-5 py-2 text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition disabled:opacity-40"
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

  if (!validId || error?.response?.status === 404) return <NotFound />;
  if (loading) return <Spinner />;
  if (error) return <ErrorMessage onRetry={retry}>Detaylar yüklenemedi.</ErrorMessage>;

  const media = toMedia(data, mediaType);
  const item = find(media);
  const cast = data.credits?.cast?.slice(0, 10) ?? [];
  const videos = (data.videos?.results ?? []).filter((v) => v.site === "YouTube");
  const trailer = videos.find((v) => v.type === "Trailer") ?? videos[0];
  const directors =
    mediaType === "movie"
      ? (data.credits?.crew ?? []).filter((c) => c.job === "Director")
      : (data.created_by ?? []);

  const facts = [
    mediaType === "movie" ? "Film" : "Dizi",
    media.year,
    data.runtime ? `${data.runtime} dk` : null,
    data.number_of_seasons ? `${data.number_of_seasons} sezon` : null,
    data.vote_count ? `TMDB ${data.vote_average.toFixed(1)}/10` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-12">
      <div className="grid md:grid-cols-[280px_1fr] gap-8">
        <div className="max-w-[280px] w-full mx-auto space-y-4">
          <div className="rounded-xl overflow-hidden shadow-lg">
            <Poster path={media.poster_path} title={media.title} />
          </div>
          {!item && <AddButton media={media} />}
        </div>

        <div className="space-y-6 min-w-0">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold">{media.title}</h1>
            <p className="text-slate-500 font-medium">{facts.join(" • ")}</p>
          </div>

          {data.genres?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {data.genres.map((genre) => (
                <span key={genre.id} className="px-3 py-1 text-xs font-semibold bg-slate-200 rounded-full">
                  {genre.name}
                </span>
              ))}
            </div>
          )}

          <p className="leading-relaxed text-slate-700">
            {data.overview || "Bu içerik için Türkçe özet bulunmuyor."}
          </p>

          {directors.length > 0 && (
            <p className="text-sm">
              <span className="font-bold">
                {mediaType === "movie" ? "Yönetmen: " : "Yaratıcı: "}
              </span>
              {directors.map((d) => d.name).join(", ")}
            </p>
          )}

          {trailer && (
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-block px-5 py-2.5 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
            >
              ▶ Fragmanı İzle
            </a>
          )}

          {item && (
            <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-5 space-y-5">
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
                  className="ml-auto text-xs font-bold text-red-500 hover:text-red-700"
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

      {cast.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-2xl font-bold">Oyuncular</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {cast.map((person) => (
              <div key={person.credit_id} className="flex items-center gap-3 min-w-0">
                {person.profile_path ? (
                  <img
                    src={imageUrl(person.profile_path, "w185")}
                    alt=""
                    loading="lazy"
                    className="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-slate-200 shrink-0" />
                )}
                <div className="min-w-0 text-sm">
                  <p className="font-bold truncate">{person.name}</p>
                  <p className="text-slate-500 truncate">{person.character}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
