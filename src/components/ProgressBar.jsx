import { progressPercent } from "../services/progress";

export default function ProgressBar({ progress }) {
  const percent = progressPercent(progress);
  return (
    <div
      role="progressbar"
      aria-label="İzlenen bölümler"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 rounded-full bg-perde/15 overflow-hidden"
    >
      <div
        className="h-full rounded-full bg-isik transition-[width] duration-700 ease-out"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
