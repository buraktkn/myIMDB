import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../services/firebase";
import { useAuth, useProfile, useToast } from "../context/contexts";
import Icon from "./Icon";
import NotificationBell from "./social/NotificationBell";

const ALL_LINKS = [
  { to: "/", label: "Ana Sayfa", icon: "home" },
  { to: "/search", label: "Keşfet", icon: "compass" },
  { to: "/top", label: "Top 100", icon: "trophy" },
  { to: "/listeler", label: "Listeler", icon: "list" },
  { to: "/akis", label: "Akış", icon: "feed", desktopOnly: true },
  { to: "/library", label: "Kütüphanem", icon: "library" },
];

// Aktif sekmenin arkasındaki ışık, sekme değişince yenisine kayar.
function Tabs({ className, linkClass, mobile = false }) {
  const { pathname } = useLocation();
  const LINKS = ALL_LINKS.filter((l) => !(mobile && l.desktopOnly));
  const active = LINKS.findIndex(({ to }) => to === pathname);

  return (
    <div
      className={`relative grid ${className}`}
      style={{ gridTemplateColumns: `repeat(${LINKS.length}, minmax(0, 1fr))`, "--tabs": LINKS.length }}
    >
      <span
        aria-hidden="true"
        className="nav-light"
        style={{
          transform: `translateX(${Math.max(active, 0) * 100}%)`,
          opacity: active < 0 ? 0 : 1,
        }}
      />
      {LINKS.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `relative flex items-center justify-center whitespace-nowrap font-semibold rounded-full transition-colors duration-300 ${linkClass} ${
              isActive ? "text-salon" : "text-perde/80 hover:text-perde"
            }`
          }
        >
          <Icon name={icon} />
          {label}
        </NavLink>
      ))}
    </div>
  );
}

function UserMenu({ user }) {
  const ref = useRef(null);
  const { profile } = useProfile();
  const year = new Date().getFullYear();
  const showToast = useToast();
  const navigate = useNavigate();
  const name = user.displayName || user.email || "Kullanıcı";
  const close = () => ref.current?.removeAttribute("open");

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!ref.current?.contains(event.target)) close();
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || !ref.current?.open) return;
      close();
      ref.current.querySelector("summary").focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    close();
    try {
      await signOut(auth);
      navigate("/");
    } catch (error) {
      console.error("Çıkış yaparken hata:", error);
      showToast("Çıkış yapılamadı.", { type: "error" });
    }
  };

  return (
    <details ref={ref} className="relative">
      <summary
        aria-label="Hesap menüsü"
        className="list-none [&::-webkit-details-marker]:hidden cursor-pointer rounded-full"
      >
        <img
          src={
            user.photoURL ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}`
          }
          alt=""
          referrerPolicy="no-referrer"
          className="w-11 h-11 rounded-full border-2 border-perde/20 hover:border-isik transition"
        />
      </summary>
      <div className="nav-menu absolute right-0 top-full mt-3 w-60 p-2 rounded-2xl bg-koltuk border border-cizgi shadow-2xl">
        <p className="px-3 pt-2 pb-3 font-bold truncate">
          {profile?.displayName || name}
          {profile && <span className="block text-xs font-normal text-los">@{profile.username}</span>}
        </p>
        {[
          profile
            ? { to: `/u/${profile.username}`, label: "Profilim" }
            : { to: "/ayarlar", label: "Profilimi oluştur ✨" },
          profile && { to: `/u/${profile.username}?sekme=gunluk`, label: "Günlüğüm" },
          { to: "/library", label: "Kütüphanem" },
          { to: "/listeler", label: "Listelerim" },
          { to: "/akis", label: "Akış" },
          { to: "/bildirimler", label: "Bildirimler" },
          { to: "/populer", label: "Popüler" },
          { to: "/uyeler", label: "Arkadaş bul" },
          profile && { to: `/u/${profile.username}/yil/${year}`, label: `${year} özetim` },
          profile && { to: `/u/${profile.username}/istatistik`, label: "İstatistiklerim" },
          profile && { to: "/ayarlar", label: "Ayarlar ve veriler" },
        ]
          .filter(Boolean)
          .map(({ to, label }) => (
            <Link
              key={to + label}
              to={to}
              onClick={close}
              className="block px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-perde/10 transition"
            >
              {label}
            </Link>
          ))}
        <button
          onClick={handleLogout}
          className="w-full text-left px-3 py-3 rounded-xl text-sm font-semibold text-los hover:bg-perde/10 hover:text-perde transition"
        >
          Çıkış Yap
        </button>
      </div>
    </details>
  );
}

export default function Navbar() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // "/" tuşu her sayfadan aramaya götürür
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target.closest?.("input, textarea, select, dialog[open]")) return;
      event.preventDefault();
      navigate("/search", { state: { focusSearch: true } });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  return (
    <>
      <header className="nav fixed top-0 inset-x-0 z-40" data-scrolled={scrolled}>
        <div className="wrap h-20 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <Link
            to="/"
            aria-label="myIMDB ana sayfa"
            className="nav-logo justify-self-start font-afis text-4xl font-black"
          >
            my<span className="text-isik">IMDB</span>
          </Link>

          <nav aria-label="Ana menü" className="hidden lg:block">
            <Tabs
              className="p-1.5 rounded-full bg-koltuk/80 backdrop-blur-xl border border-perde/15 shadow-2xl"
              linkClass="gap-2 px-3 xl:px-5 h-11 text-sm [&_svg]:shrink-0 [&_svg]:hidden xl:[&_svg]:block"
            />
          </nav>

          <div className="col-start-3 justify-self-end flex items-center gap-3">
            <Link
              to="/search"
              state={{ focusSearch: true }}
              aria-label="Film veya dizi ara"
              title="Ara ( / )"
              className="w-11 h-11 rounded-full flex items-center justify-center bg-koltuk/80 backdrop-blur-xl border border-perde/15 hover:bg-isik hover:text-salon hover:border-isik transition duration-200"
            >
              <Icon name="search" />
            </Link>
            {user && <NotificationBell />}
            {user ? (
              <UserMenu user={user} />
            ) : (
              !loading && (
                <Link to="/login" className="btn-isik !px-5 h-11 !py-0 text-sm whitespace-nowrap">
                  Giriş Yap
                </Link>
              )
            )}
          </div>
        </div>
      </header>

      {/* Telefon ve tablette başparmağın ulaştığı yerde */}
      <nav
        aria-label="Ana menü"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none"
      >
        <Tabs
          mobile
          className="pointer-events-auto max-w-md mx-auto p-1.5 rounded-[1.6rem] bg-koltuk/90 backdrop-blur-xl border border-perde/15 shadow-2xl"
          linkClass="flex-col gap-0.5 h-14 text-[11px] !rounded-[1.25rem]"
        />
      </nav>
    </>
  );
}
