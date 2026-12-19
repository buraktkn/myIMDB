// Dizi ilerlemesi tek bir "en son izlenen bölüm" olarak tutulur:
// { season, episode, seasonDone, watched, total }

export const formatEpisode = ({ season, episode }) => `S${season} B${episode}`;

export const progressPercent = ({ watched, total }) =>
  total ? Math.min(100, Math.round((watched / total) * 100)) : 0;

// Özel bölümler (0. sezon) ve henüz yayınlanmamış sezonlar takibe dahil değil
export const airedSeasons = (show) => {
  const last = show.last_episode_to_air;
  if (!last) return [];
  return (show.seasons ?? []).filter(
    (s) =>
      s.season_number > 0 &&
      s.season_number <= last.season_number &&
      s.episode_count > 0,
  );
};

const countBefore = (seasons, number) =>
  seasons
    .filter((s) => s.season_number < number)
    .reduce((sum, s) => sum + s.episode_count, 0);

export const countAired = (show) => {
  const seasons = airedSeasons(show);
  const last = show.last_episode_to_air;
  const current = seasons.find((s) => s.season_number === last?.season_number);
  if (!current) return countBefore(seasons, Infinity);
  return (
    countBefore(seasons, current.season_number) +
    Math.min(current.episode_count, last.episode_number)
  );
};

export const isWatched = (progress, season, episode) =>
  Boolean(progress) &&
  (season < progress.season ||
    (season === progress.season &&
      (progress.seasonDone || episode <= progress.episode)));

// Listedeki index'inci bölüme kadar (dahil) izlendi say
export const progressAt = (show, season, episodes, index) => ({
  season,
  episode: episodes[index].episode_number,
  seasonDone: index === episodes.length - 1,
  watched: countBefore(airedSeasons(show), season) + index + 1,
  total: countAired(show),
});

// index'inci bölümün işaretini kaldır: bir önceki bölüme dön
export const progressBefore = (show, season, episodes, index) => {
  if (index > 0) return progressAt(show, season, episodes, index - 1);
  const previous = airedSeasons(show)
    .filter((s) => s.season_number < season)
    .at(-1);
  if (!previous) return null;
  return {
    season: previous.season_number,
    episode: previous.episode_count,
    seasonDone: true,
    watched: countBefore(airedSeasons(show), season),
    total: countAired(show),
  };
};
