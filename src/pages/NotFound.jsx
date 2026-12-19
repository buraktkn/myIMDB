import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="wrap rise text-center pt-44 pb-24 space-y-6">
      <h1 className="text-6xl">Aradığın sayfa bulunamadı</h1>
      <Link to="/" className="btn-isik">
        Ana Sayfaya Dön
      </Link>
    </div>
  );
}
