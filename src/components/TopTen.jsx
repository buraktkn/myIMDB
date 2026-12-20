import { Link } from "react-router-dom";
import { useTmdb } from "../hooks/useTmdb";
import { tmdbPaths, toMedia } from "../services/tmdb";
import MediaCard from "./MediaCard";

// Dev sıra numaralı, yana kayan ilk 10 şeridi.
export default function TopTen() {
  const { data } = useTmdb(tmdbPaths.top("movie"));
  if (!data) return null;

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-4xl sm:text-5xl">Tüm zamanların en iyileri</h2>
        <Link
          to="/top"
          className="text-sm font-bold text-isik hover:underline underline-offset-4 whitespace-nowrap"
        >
          Top 100
        </Link>
      </div>
      <ol className="strip flex gap-2 sm:gap-4 overflow-x-auto snap-x pb-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {data.results.slice(0, 10).map((item, i) => (
          <li key={item.id} className="relative shrink-0 snap-start scroll-ml-4 sm:scroll-ml-8 pl-14 sm:pl-24">
            <span aria-hidden="true" className="rank-giant">
              {i + 1}
            </span>
            <div className="relative w-32 sm:w-44">
              <MediaCard media={toMedia(item, "movie")} index={i} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
