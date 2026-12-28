import { useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl } from "../../services/tmdb";
import Avatar, { PersonName } from "../Avatar";
import { RatingBadge } from "../StarRating";
import LikeButton from "./LikeButton";
import { formatDay } from "./format";
import RichText from "./RichText";
import ReportButton from "./ReportButton";
import { TagChips } from "./TagInput";
import { useAuth } from "../../context/contexts";

// Bir günlük kaydı / inceleme kartı. showMedia: afiş ve film adı göster
export default function LogCard({ log, showMedia = true, showAuthor = true, full = false }) {
  const { user } = useAuth();
  const [reveal, setReveal] = useState(false);
  const hidden = log.spoiler && !reveal;
  const to = `/${log.media.media_type}/${log.media.id}`;

  return (
    <article className="flex gap-4 py-5 border-b border-cizgi last:border-0">
      {showMedia && (
        <Link to={to} className="shrink-0 w-16 sm:w-20">
          <img
            src={imageUrl(log.poster || log.media.poster_path, "w185")}
            alt={log.media.title}
            loading="lazy"
            className="rounded-lg aspect-[2/3] object-cover w-full bg-cizgi"
          />
        </Link>
      )}
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {showAuthor && (
            <span className="flex items-center gap-2 text-sm">
              <Avatar person={log} size="w-6 h-6" />
              <PersonName person={log} />
            </span>
          )}
          {showMedia && (
            <Link to={to} className="font-afis text-2xl font-extrabold hover:text-isik transition leading-none">
              {log.media.title} <span className="text-los text-lg">{log.media.year}</span>
            </Link>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <RatingBadge value={log.rating} className="text-xl" />
          {log.liked && <span className="text-kadife" title="Sevdi">♥</span>}
          {log.rewatch && <span className="text-los text-xs font-bold" title="Tekrar izledi">↻ tekrar</span>}
          <span className="text-los text-xs">{formatDay(log.watchedOn)} izledi</span>
        </div>
        {log.review && (
          <div className="text-sm leading-relaxed text-perde/90">
            {hidden ? (
              <button onClick={() => setReveal(true)} className="text-los italic hover:text-perde">
                Bu inceleme sürpriz bozan içeriyor. Göstermek için dokun.
              </button>
            ) : (
              <RichText text={log.review} className={full ? "" : "line-clamp-6"} />
            )}
          </div>
        )}
        {log.tags?.length > 0 && <TagChips tags={log.tags} />}
        <div className="flex items-center gap-5 pt-1">
          <LikeButton kind="logs" id={log.id} count={log.likeCount} ownerId={log.uid} title={log.media.title} />
          {log.review && !full && (
            <Link to={`/inceleme/${log.id}`} className="text-sm font-bold text-los hover:text-perde">
              Yorumlar →
            </Link>
          )}
          {user && user.uid !== log.uid && log.review && (
            <ReportButton kind="log" id={log.id} path={`logs/${log.id}`} className="ml-auto" />
          )}
        </div>
      </div>
    </article>
  );
}
