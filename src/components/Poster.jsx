import { imageUrl } from "../services/tmdb";

export default function Poster({ path, title }) {
  if (!path) {
    return (
      <div className="w-full aspect-[2/3] bg-slate-200 text-slate-500 flex items-center justify-center p-4 text-center text-sm font-medium">
        {title}
      </div>
    );
  }
  return (
    <img
      src={imageUrl(path)}
      alt={title}
      loading="lazy"
      className="w-full object-cover aspect-[2/3]"
    />
  );
}
