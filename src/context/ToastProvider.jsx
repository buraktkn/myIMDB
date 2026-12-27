import { useCallback, useEffect, useState } from "react";
import { ToastContext } from "./contexts";

export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  // action: { label, onClick } — örn. "Geri Al"
  const showToast = useCallback(
    (message, { type = "info", action } = {}) =>
      setToast({ message, type, action }),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    // Geri alma seçeneği olan bildirimlere daha uzun süre tanınır
    const timer = setTimeout(() => setToast(null), toast.action ? 8000 : 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        role="status"
        className="fixed bottom-28 lg:bottom-6 inset-x-4 z-50 flex justify-center pointer-events-none"
      >
        {toast && (
          <div
            key={toast.message}
            className={`pointer-events-auto pop flex items-center gap-4 px-5 py-3 rounded-2xl shadow-2xl text-sm font-semibold ${
              toast.type === "error" ? "bg-kadife text-white" : "bg-perde text-salon"
            }`}
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                onClick={() => {
                  setToast(null);
                  toast.action.onClick();
                }}
                className="font-bold underline underline-offset-4 whitespace-nowrap"
              >
                {toast.action.label}
              </button>
            )}
            <button onClick={() => setToast(null)} aria-label="Bildirimi kapat">
              ✕
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
