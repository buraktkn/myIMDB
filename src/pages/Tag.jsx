import { useParams } from "react-router-dom";
import { useProfile } from "../context/contexts";
import { useAsync } from "../hooks/useAsync";
import { getTaggedLists, getTaggedLogs, normalizeTag } from "../services/social";
import ListCard from "../components/social/ListCard";
import LogCard from "../components/social/LogCard";

export default function Tag() {
  const { tag: raw } = useParams();
  const tag = normalizeTag(decodeURIComponent(raw));
  const { blocked } = useProfile();
  const logs = useAsync(() => getTaggedLogs(tag), [tag]);
  const lists = useAsync(() => getTaggedLists(tag), [tag]);
  const shownLogs = (logs.data ?? []).filter((l) => !blocked.has(l.uid));
  const shownLists = (lists.data ?? []).filter((l) => !blocked.has(l.ownerId));
  const empty = !logs.loading && !lists.loading && !shownLogs.length && !shownLists.length;

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 space-y-12">
      <header className="rise space-y-2">
        <p className="text-sm text-los">Etiket</p>
        <h1 className="text-6xl sm:text-8xl break-words">
          <span className="text-isik">#</span>
          {tag}
        </h1>
      </header>
      {(logs.loading || lists.loading) && <div className="skeleton h-40 rounded-2xl" />}
      {empty && <p className="text-los">Bu etiketle henüz bir şey paylaşılmadı.</p>}
      {shownLists.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-4xl">Listeler</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {shownLists.map((l) => <ListCard key={l.id} list={l} />)}
          </div>
        </section>
      )}
      {shownLogs.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-4xl">İzleme kayıtları</h2>
          <div className="bg-koltuk/50 rounded-2xl px-4 sm:px-6">
            {shownLogs.map((l) => <LogCard key={l.id} log={l} />)}
          </div>
        </section>
      )}
    </div>
  );
}
