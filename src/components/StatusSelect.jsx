import { STATUSES } from "../services/library";

export default function StatusSelect({ value, onChange }) {
  return (
    <select
      value={value || STATUSES[0]}
      onChange={(e) => onChange(e.target.value)}
      aria-label="İzleme durumu"
      className="w-full text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 rounded-md py-2 px-2 focus:outline-none focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 cursor-pointer"
    >
      {STATUSES.map((status) => (
        <option key={status}>{status}</option>
      ))}
    </select>
  );
}
