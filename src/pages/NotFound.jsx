import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="text-center py-24 space-y-6">
      <h1 className="text-3xl font-bold">Aradığın sayfa bulunamadı</h1>
      <Link to="/" className="inline-block px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition">
        Ana Sayfaya Dön
      </Link>
    </div>
  );
}
