import { STATUSES } from "../services/library";

export default function StatusSelect({ value, onChange }) {
  return (
    <select
      value={value || STATUSES[0]}
      onChange={(e) => onChange(e.target.value)}
      aria-label="İzleme durumu"
      className="field w-full text-xs font-bold py-2 px-2 cursor-pointer"
    >
      {STATUSES.map((status) => (
        <option key={status}>{status}</option>
      ))}
    </select>
  );
}
