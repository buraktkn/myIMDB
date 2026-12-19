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
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        role="status"
        className="fixed bottom-6 inset-x-4 z-50 flex justify-center pointer-events-none"
      >
        {toast && (
          <div
            className={`pointer-events-auto flex items-center gap-4 px-5 py-3 rounded-xl shadow-xl text-sm font-medium text-white ${
              toast.type === "error" ? "bg-red-600" : "bg-slate-900"
            }`}
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                onClick={() => {
                  setToast(null);
                  toast.action.onClick();
                }}
                className="font-bold text-yellow-400 hover:text-yellow-300 whitespace-nowrap"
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
