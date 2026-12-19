import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../services/firebase";
import { useAuth, useToast } from "../context/contexts";

const linkClass = ({ isActive }) =>
  `text-sm font-medium hover:text-yellow-600 transition ${
    isActive ? "text-yellow-600" : "text-slate-700"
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
    <nav className="fixed top-0 left-0 w-full z-40 bg-white shadow-sm border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between">
        <Link
          to="/"
          onClick={close}
          className="text-3xl font-bold tracking-tight text-slate-950 hover:text-yellow-600 transition duration-150"
        >
          myIMDB
        </Link>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden w-10 h-10 text-2xl text-slate-700"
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
            <div className="flex items-center gap-4 md:pl-6 md:border-l border-slate-200">
              <img
                src={
                  user.photoURL ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}`
                }
                alt=""
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-slate-200"
              />
              <span className="text-sm font-semibold text-slate-700">
                {name.split(" ")[0]}
              </span>
              <button
                onClick={handleLogout}
                className="text-xs font-bold text-red-500 hover:text-red-700 transition"
              >
                Çıkış
              </button>
            </div>
          ) : (
            !loading && (
              <Link
                to="/login"
                onClick={close}
                className="px-5 py-2.5 rounded-full text-sm font-semibold bg-yellow-500 text-white shadow-sm hover:bg-yellow-600 transition"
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
