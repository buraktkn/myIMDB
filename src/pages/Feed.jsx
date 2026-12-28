import { Link } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { useProfile } from "../context/contexts";
import { getFeed, getFollowing, getRecentReviews } from "../services/social";
import LogCard from "../components/social/LogCard";
import ProfileGate from "../components/social/ProfileGate";

function FriendsFeed() {
  const { profile, blocked } = useProfile();
  const { data, loading } = useAsync(async () => {
    const following = await getFollowing(profile.id);
    return { following, logs: following.length ? await getFeed(following) : [] };
  }, [profile.id]);

  if (loading) return <div className="skeleton h-64 rounded-2xl" />;
  if (!data.following.length) {
    return (
      <div className="bg-koltuk rounded-2xl p-8 text-center space-y-4">
        <p className="text-lg font-bold">Henüz kimseyi takip etmiyorsun.</p>
        <p className="text-los text-sm">Arkadaşlarını bul; izledikleri ve incelemeleri burada akacak.</p>
        <Link to="/uyeler" className="btn-isik">Üyeleri ara</Link>
      </div>
    );
  }
  if (!data.logs.length) return <p className="text-los">Takip ettiklerin henüz bir şey kaydetmemiş.</p>;
  return <div>{data.logs.filter((l) => !blocked.has(l.uid)).map((log) => <LogCard key={log.id} log={log} />)}</div>;
}

function Community() {
  const { blocked } = useProfile();
  const { data, loading } = useAsync(getRecentReviews, []);
  if (loading) return <div className="skeleton h-64 rounded-2xl" />;
  if (!data?.length) return <p className="text-los">Henüz inceleme yazılmamış. İlk incelemeyi sen yaz!</p>;
  return <div>{data.filter((l) => !blocked.has(l.uid)).map((log) => <LogCard key={log.id} log={log} />)}</div>;
}

export default function Feed() {
  return (
    <div className="wrap pt-32 pb-16 grid lg:grid-cols-[1fr_380px] gap-12">
      <div className="space-y-8 min-w-0">
        <div className="rise space-y-2">
          <h1 className="text-6xl sm:text-8xl">Akış</h1>
          <p className="text-los">Takip ettiklerinin izledikleri, puanları ve incelemeleri.</p>
        </div>
        <ProfileGate reason="Arkadaşlarının akışını görmek için">
          <FriendsFeed />
        </ProfileGate>
      </div>
      <aside className="space-y-4">
        <h2 className="text-3xl">Topluluktan son incelemeler</h2>
        <Community />
      </aside>
    </div>
  );
}
