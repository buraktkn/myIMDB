import { useToast } from "../../context/contexts";

// Telefonda paylaşım menüsünü açar, bilgisayarda bağlantıyı kopyalar.
export default function ShareButton({ title, text, url, disabledReason = "", className = "btn-isik w-full" }) {
  const showToast = useToast();

  const share = async () => {
    if (disabledReason) {
      showToast(disabledReason);
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    await navigator.clipboard.writeText(url);
    showToast("Bağlantı kopyalandı, arkadaşına gönderebilirsin.");
  };

  return (
    <button type="button" onClick={share} className={className}>
      Paylaş
    </button>
  );
}
