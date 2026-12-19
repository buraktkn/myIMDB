import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../services/firebase";
import { useAuth, useToast } from "../context/contexts";

const linkClass = ({ isActive }) =>
  `text-sm font-medium hover:text-isik transition ${
    isActive ? "text-isik" : "text-perde"
  }`;

export default function Navbar() {
  const { user, loading } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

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

  const name = user?.displayName || user?.email || "Kullanıcı";

  return (
    <nav className="fixed top-0 left-0 w-full z-40 bg-salon/80 backdrop-blur-lg border-b border-perde/10">
      <div className="wrap py-3 flex flex-wrap items-center justify-between">
        <Link
          to="/"
          onClick={close}
          className="font-afis text-3xl font-black hover:text-isik transition duration-150"
        >
          my<span className="text-isik">IMDB</span>
        </Link>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden w-10 h-10 text-2xl"
          aria-label="Menü"
          aria-expanded={open}
          aria-controls="ana-menu"
        >
          {open ? "✕" : "☰"}
        </button>

        <div
          id="ana-menu"
          className={`${open ? "flex" : "hidden"} w-full flex-col items-start gap-4 pt-4 md:flex md:w-auto md:flex-row md:items-center md:gap-6 md:pt-0`}
        >
          <NavLink to="/search" onClick={close} className={linkClass}>
            Keşfet
          </NavLink>
          <NavLink to="/library" onClick={close} className={linkClass}>
            Kütüphanem
          </NavLink>

          {user ? (
            <div className="flex items-center gap-4 md:pl-6 md:border-l border-cizgi">
              <img
                src={
                  user.photoURL ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}`
                }
                alt=""
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-cizgi"
              />
              <span className="text-sm font-semibold">
                {name.split(" ")[0]}
              </span>
              <button
                onClick={handleLogout}
                className="text-xs font-bold text-los hover:text-perde transition"
              >
                Çıkış
              </button>
            </div>
          ) : (
            !loading && (
              <Link
                to="/login"
                onClick={close}
                className="btn-isik !px-5 !py-2 text-sm"
              >
                Giriş Yap
              </Link>
            )
          )}
        </div>
      </div>
    </nav>
  );
}
