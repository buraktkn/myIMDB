import { Link } from "react-router-dom";
import Poster from "./Poster";

export function MediaGrid({ children }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
      {children}
    </div>
  );
}

// children: kartın altındaki işlemler (ekle butonu, puan vb.)
export default function MediaCard({ media, children }) {
  return (
    <div className="relative bg-white rounded-xl overflow-hidden shadow hover:shadow-lg transition-shadow border border-slate-100 flex flex-col">
      <Link
        to={`/${media.media_type}/${media.id}`}
        className="flex-1 hover:text-yellow-700 transition"
      >
        <Poster path={media.poster_path} title={media.title} />
        <div className="px-4 pt-4">
          <h3 className="font-bold text-sm line-clamp-2 leading-snug" title={media.title}>
            {media.title}
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            {[media.year, media.media_type === "movie" ? "Film" : "Dizi"]
              .filter(Boolean)
              .join(" • ")}
          </p>
        </div>
      </Link>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}
