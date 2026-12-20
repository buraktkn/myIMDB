import {
  createBrowserRouter,
  Outlet,
  RouterProvider,
  ScrollRestoration,
} from "react-router-dom";
import ToastProvider from "./context/ToastProvider";
import AuthProvider from "./context/AuthProvider";
import LibraryProvider from "./context/LibraryProvider";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Library from "./pages/Library";
import Detail from "./pages/Detail";
import Login from "./pages/Login";
import Top from "./pages/Top";
import NotFound from "./pages/NotFound";

function Layout() {
  return (
    <ToastProvider>
      <AuthProvider>
        <LibraryProvider>
          <ScrollRestoration />
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <Outlet />
            </main>
            <footer className="text-center text-xs text-los p-8 pb-32 lg:pb-8">
              Bu ürün TMDB API'sini kullanır ancak TMDB tarafından onaylanmamış
              veya sertifikalandırılmamıştır.
            </footer>
          </div>
        </LibraryProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/search", element: <Search /> },
      { path: "/top", element: <Top /> },
      { path: "/library", element: <Library /> },
      { path: "/movie/:id", element: <Detail key="movie" mediaType="movie" /> },
      { path: "/tv/:id", element: <Detail key="tv" mediaType="tv" /> },
      { path: "/login", element: <Login /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
