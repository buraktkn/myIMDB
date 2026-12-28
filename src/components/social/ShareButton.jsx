import { useState } from "react";
import { useToast } from "../../context/contexts";
import Dialog from "../Dialog";

// Paylaş: bağlantıyı her zaman gösterir; kopyala, WhatsApp ve telefonun paylaşım menüsü.
// Paylaşılamayan bir şeyse (özel liste) onMakeShareable ile tek dokunuşla açılabilir.
export default function ShareButton({ title, text, url, disabledReason = "", onMakeShareable, className = "btn-isik w-full" }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const blocked = Boolean(disabledReason);
  const message = `${text ? text + " " : ""}${url}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      showToast("Bağlantı kopyalandı, arkadaşına gönderebilirsin.");
    } catch {
      document.getElementById("share-link")?.select();
      showToast("Bağlantıyı seçtim, kopyalayabilirsin.");
    }
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      if (error.name !== "AbortError") copy();
    }
  };
  const makeShareable = async () => {
    setBusy(true);
    try {
      await onMakeShareable();
      showToast("Liste artık bağlantıyla görülebilir.");
    } catch (error) {
      console.error(error);
      showToast("Ayar değiştirilemedi.", { type: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        Paylaş
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Paylaş">
        {blocked ? (
          <div className="space-y-4">
            <p className="text-los">{disabledReason}</p>
            {onMakeShareable && (
              <>
                <p className="text-sm text-los">
                  “Bağlantıya sahip olanlar” yaparsan bağlantıyı attığın kişi listeyi görebilir ama değiştiremez. Liste aramalarda ve profilinde görünmez.
                </p>
                <button type="button" disabled={busy} onClick={makeShareable} className="btn-isik w-full">
                  {busy ? "Kaydediliyor…" : "Bağlantıyla paylaşılabilir yap"}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-los">Bu bağlantıyı alan herkes görebilir, giriş yapmadan da. Değişiklik yapamaz.</p>
            <div className="flex gap-2">
              <input
                id="share-link"
                readOnly
                value={url}
                onFocus={(e) => e.target.select()}
                className="field flex-1 min-w-0 text-sm"
                aria-label="Paylaşım bağlantısı"
              />
              <button type="button" onClick={copy} className="btn-isik shrink-0">Kopyala</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noreferrer"
                className="btn-cam text-center"
              >
                WhatsApp
              </a>
              {typeof navigator !== "undefined" && navigator.share ? (
                <button type="button" onClick={nativeShare} className="btn-cam">Diğer</button>
              ) : (
                <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(message)}`} className="btn-cam text-center">E-posta</a>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
