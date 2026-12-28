import { useState } from "react";
import { useAuth, useToast } from "../../context/contexts";
import { REPORT_REASONS, report } from "../../services/social";
import Dialog from "../Dialog";

// kind: log | comment | list | profile; path: içeriğin site içi adresi
export default function ReportButton({ kind, id, path, label = "Şikâyet et", className = "" }) {
  const { user } = useAuth();
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await report(user.uid, { kind, id, path, reason, note });
      showToast("Şikâyetin bize ulaştı. Teşekkürler.");
      setOpen(false);
      setNote("");
    } catch (error) {
      console.error("Şikâyet gönderilemedi:", error);
      showToast("Şikâyet gönderilemedi.", { type: "error" });
    }
    setBusy(false);
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`text-xs text-los hover:text-kadife ${className}`}>
        {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Şikâyet et">
        <form onSubmit={send} className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold mb-1">Sorun ne?</legend>
            {REPORT_REASONS.map((r) => (
              <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-isik" />
                {r}
              </label>
            ))}
          </fieldset>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Eklemek istediğin bir şey var mı? (isteğe bağlı)"
            className="field w-full p-3 text-sm"
          />
          <div className="flex gap-3">
            <button type="button" onClick={() => setOpen(false)} className="btn-cam flex-1">Vazgeç</button>
            <button disabled={busy} className="btn-isik flex-1">{busy ? "Gönderiliyor..." : "Gönder"}</button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
