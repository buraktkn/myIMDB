import { useEffect, useRef } from "react";

// Kapanınca onClose çağrılır; içerik sadece açıkken oluşturulur.
export default function Dialog({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`w-[calc(100%-2rem)] ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[90svh] rounded-3xl bg-koltuk text-perde border border-cizgi p-0 shadow-2xl`}
    >
      {open && (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-3xl sm:text-4xl">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="w-9 h-9 shrink-0 rounded-full bg-perde/10 hover:bg-perde/20 transition"
            >
              ✕
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
