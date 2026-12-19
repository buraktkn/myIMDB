import { formatEpisode } from "../services/progress";
import ProgressBar from "./ProgressBar";

// Kartlarda: kalınan bölüm ve ilerleme çubuğu
export default function EpisodeProgress({ progress }) {
  return (
    <div className="space-y-1.5">
      <p className="flex justify-between text-xs font-bold">
        <span className="text-isik">{formatEpisode(progress)}</span>
        <span className="text-los">
          {progress.watched}/{progress.total}
        </span>
      </p>
      <ProgressBar progress={progress} />
    </div>
  );
}
