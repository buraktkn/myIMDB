export function Spinner() {
  return (
    <div className="flex justify-center items-center h-[40vh]" role="status" aria-label="Yükleniyor">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500" />
    </div>
  );
}

export function ErrorMessage({ children, onRetry }) {
  return (
    <div className="text-center py-12 space-y-4" role="alert">
      <p className="text-slate-600">{children}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition"
        >
          Tekrar Dene
        </button>
      )}
    </div>
  );
}
