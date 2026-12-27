import { Link } from "react-router-dom";
import Avatar from "../Avatar";
import { PosterStack } from "./SortableItems";
import { VISIBILITY } from "../../services/social";

export default function ListCard({ list }) {
  const people = Object.entries(list.members ?? {}).map(([uid, m]) => ({ uid, ...m }));
  return (
    <Link to={`/liste/${list.id}`} className="group block space-y-3">
      <div className="transition group-hover:-translate-y-1 duration-300">
        <PosterStack items={list.items ?? []} />
      </div>
      <div>
        <h3 className="font-bold group-hover:text-isik transition line-clamp-1">{list.title}</h3>
        <div className="flex items-center gap-2 text-xs text-los mt-1">
          <span className="flex -space-x-2">
            {people.slice(0, 3).map((p) => (
              <Avatar key={p.uid} person={p} size="w-5 h-5" link={false} />
            ))}
          </span>
          <span className="truncate">
            {people.length > 1 ? `${people.length} kişilik ortak liste` : people[0]?.displayName}
          </span>
          <span>· {list.itemCount ?? list.items?.length ?? 0} yapım</span>
          {list.likeCount > 0 && <span>· ♥ {list.likeCount}</span>}
          {list.visibility !== "public" && <span title={VISIBILITY[list.visibility]}>· 🔒</span>}
        </div>
      </div>
    </Link>
  );
}
