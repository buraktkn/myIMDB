import { BrowserRouter, Routes, Route } from "react-router-dom";
import ToastProvider from "./context/ToastProvider";
import AuthProvider from "./context/AuthProvider";
import LibraryProvider from "./context/LibraryProvider";
import Navbar from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Library from "./pages/Library";
import Detail from "./pages/Detail";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LibraryProvider>
            <ScrollToTop />
            <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pt-24">
              <Navbar />
              <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/library" element={<Library />} />
                  <Route path="/movie/:id" element={<Detail mediaType="movie" />} />
                  <Route path="/tv/:id" element={<Detail mediaType="tv" />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <footer className="text-center text-xs text-slate-500 p-6">
                Bu ürün TMDB API'sini kullanır ancak TMDB tarafından onaylanmamış
                veya sertifikalandırılmamıştır.
              </footer>
            </div>
          </LibraryProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
