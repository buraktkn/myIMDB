import { Link } from "react-router-dom";

const fallback = (name) =>
  `https://ui-avatars.com/api/?background=3a2b32&color=f6efe6&name=${encodeURIComponent(name || "?")}`;

export default function Avatar({ person, size = "w-10 h-10", link = true, ring = false }) {
  const name = person?.displayName || person?.username;
  const img = (
    <img
      src={person?.photoURL || fallback(name)}
      alt=""
      referrerPolicy="no-referrer"
      loading="lazy"
      className={`${size} rounded-full object-cover shrink-0 bg-cizgi ${ring ? "border-2 border-isik" : ""}`}
    />
  );
  if (!link || !person?.username) return img;
  return (
    <Link to={`/u/${person.username}`} aria-label={`${name} profili`} className="shrink-0 rounded-full">
      {img}
    </Link>
  );
}

export function PersonName({ person, className = "" }) {
  return (
    <Link to={`/u/${person.username}`} className={`font-bold hover:text-isik transition ${className}`}>
      {person.displayName || person.username}
    </Link>
  );
}
