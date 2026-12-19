import { useState } from "react";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths } from "../services/tmdb";
import {
  airedSeasons,
  countAired,
  formatEpisode,
  isWatched,
  progressAt,
  progressBefore,
} from "../services/progress";
import { ErrorMessage } from "./Feedback";
import ProgressBar from "./ProgressBar";

const TODAY = new Date().toISOString().slice(0, 10);
const FINISHED = ["Ended", "Canceled"];

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// Sezon bittiyse bir sonrakini, yoksa kalınan sezonu aç
const defaultSeason = (seasons, progress) => {
  if (!progress) return seasons[0].season_number;
  const next = seasons.find((s) => s.season_number > progress.season);
  return progress.seasonDone && next ? next.season_number : progress.season;
};

function Tracker({ show, seasons, item, onUpdate }) {
  const progress = item.progress ?? null;
  const [picked, setPicked] = useState(null);
  const season = picked ?? defaultSeason(seasons, progress);
  const { data, error, loading, retry } = useTmdb(tmdbPaths.season(show.id, season));

  const total = countAired(show);
  const episodes = data?.episodes ?? [];
  const hasAired = (episode) =>
    episode.air_date
      ? episode.air_date <= TODAY
      : season < show.last_episode_to_air.season_number;
  const nextIndex = episodes.findIndex(
    (e) => hasAired(e) && !isWatched(progress, season, e.episode_number),
  );
  const remaining = Math.max(0, total - (progress?.watched ?? 0));

  const save = (next) => {
    const done = next && next.watched >= next.total;
    let status = item.status;
    if (done && FINISHED.includes(show.status)) status = "İzlendi";
    else if (next) status = "İzleniyor";
    onUpdate({ progress: next, status });
  };

  const toggle = (index) => {
    const { episode_number } = episodes[index];
    const isLast =
      progress?.season === season && progress.episode === episode_number;
    save(
      isLast
        ? progressBefore(show, season, episodes, index)
        : progressAt(show, season, episodes, index),
    );
  };

  return (
    <section className="space-y-6" aria-label="Bölüm takibi">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-4xl sm:text-5xl">Nerede kaldın?</h2>
          <p className="text-los">
            {progress
              ? `Son izlediğin: ${progress.season}. sezon ${progress.episode}. bölüm. ${
                  remaining > 0 ? `${remaining} bölüm kaldı.` : "Yayınlanan tüm bölümleri izledin."
                }`
              : "Son izlediğin bölüme dokun, öncekiler de izlendi sayılır."}
          </p>
        </div>
        {nextIndex >= 0 && (
          <button
            onClick={() => {
              setPicked(null);
              save(progressAt(show, season, episodes, nextIndex));
            }}
            className="btn-isik"
          >
            {formatEpisode({ season, episode: episodes[nextIndex].episode_number })} izledim
          </button>
        )}
      </div>

      <ProgressBar progress={{ watched: progress?.watched ?? 0, total }} />

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
        {seasons.map((s) => (
          <button
            key={s.season_number}
            onClick={() => setPicked(s.season_number)}
            aria-pressed={season === s.season_number}
            className={season === s.season_number ? "chip-on" : "chip-off"}
          >
            {s.season_number}. sezon
          </button>
        ))}
      </div>

      {loading && <div className="skeleton h-64 rounded-2xl" role="status" aria-label="Yükleniyor" />}
      {error && <ErrorMessage onRetry={retry}>Bölümler yüklenemedi.</ErrorMessage>}
      {episodes.length > 0 && (
        <ol className="bg-koltuk/80 rounded-2xl p-2 max-h-[460px] overflow-y-auto">
          {episodes.map((episode, index) => {
            const watched = isWatched(progress, season, episode.episode_number);
            const aired = hasAired(episode);
            return (
              <li key={episode.id}>
                <button
                  onClick={() => toggle(index)}
                  disabled={!aired}
                  aria-pressed={watched}
                  aria-label={`${episode.episode_number}. bölüm: ${episode.name}`}
                  className="w-full flex items-center gap-4 px-3 py-3 rounded-xl text-left transition hover:bg-perde/5 disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <span
                    key={String(watched)}
                    className={`shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center text-sm font-bold ${
                      watched ? "pop bg-isik border-isik text-salon" : "border-los/50"
                    }`}
                  >
                    {watched && "✓"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block font-semibold truncate ${watched ? "text-los" : ""}`}>
                      {episode.episode_number}. {episode.name}
                    </span>
                    {episode.air_date && (
                      <span className="block text-xs text-los">
                        {formatDate(episode.air_date)}
                        {!aired && " tarihinde yayınlanacak"}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default function EpisodeTracker({ show, ...props }) {
  const seasons = airedSeasons(show);
  if (seasons.length === 0) return null;
  return <Tracker show={show} seasons={seasons} {...props} />;
}
