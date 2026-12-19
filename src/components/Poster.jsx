import { imageUrl } from "../services/tmdb";

export default function Poster({ path, title, eager = false }) {
  if (!path) {
    return (
      <div className="w-full aspect-[2/3] bg-cizgi text-los flex items-center justify-center p-4 text-center text-sm font-medium">
        {title}
      </div>
    );
  }
  return (
    <img
      src={imageUrl(path)}
      alt={title}
      loading={eager ? "eager" : "lazy"}
      decoding={eager ? "sync" : "async"}
      className="w-full object-cover aspect-[2/3] bg-koltuk"
    />
  );
}
