import { Link, useParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { getLog } from "../services/social";
import Comments from "../components/social/Comments";
import LogCard from "../components/social/LogCard";

export default function ReviewPage() {
  const { id } = useParams();
  const { data: log, loading } = useAsync(() => getLog(id), [id]);

  if (loading) return <div className="wrap pt-32"><div className="skeleton h-64 rounded-2xl" /></div>;
  if (!log) {
    return (
      <div className="wrap pt-40 text-center space-y-4">
        <h1 className="text-5xl">İnceleme bulunamadı</h1>
        <Link to="/akis" className="btn-isik">Akışa dön</Link>
      </div>
    );
  }
  return (
    <div className="wrap pt-32 pb-16 max-w-3xl space-y-10">
      <div className="bg-koltuk/70 rounded-3xl px-5 sm:px-8">
        <LogCard log={log} full />
      </div>
      <Comments kind="logs" id={log.id} ownerId={log.uid} title={log.media.title} />
    </div>
  );
}
