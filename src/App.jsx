import Person from "./pages/Person";
import {
  createBrowserRouter,
  Outlet,
  RouterProvider,
  ScrollRestoration,
} from "react-router-dom";
import ToastProvider from "./context/ToastProvider";
import AuthProvider from "./context/AuthProvider";
import LibraryProvider from "./context/LibraryProvider";
import ProfileProvider from "./context/ProfileProvider";
import Navbar from "./components/Navbar";
import WatchlistSync from "./components/social/WatchlistSync";
import Notifications from "./pages/Notifications";
import Popular from "./pages/Popular";
import Tag from "./pages/Tag";
import Stats from "./pages/Stats";
import Browse from "./pages/Browse";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Library from "./pages/Library";
import Detail from "./pages/Detail";
import Login from "./pages/Login";
import Top from "./pages/Top";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import YearReview from "./pages/YearReview";
import Lists from "./pages/Lists";
import ListPage from "./pages/ListPage";
import JoinList from "./pages/JoinList";
import Feed from "./pages/Feed";
import Members from "./pages/Members";
import Settings from "./pages/Settings";
import ReviewPage from "./pages/ReviewPage";

function Layout() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ProfileProvider>
        <LibraryProvider>
          <ScrollRestoration />
          <WatchlistSync />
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
        </ProfileProvider>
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
      { path: "/kisi/:id", element: <Person /> },
      { path: "/login", element: <Login /> },
      { path: "/u/:username", element: <Profile /> },
      { path: "/u/:username/yil/:year", element: <YearReview /> },
      { path: "/u/:username/istatistik", element: <Stats /> },
      { path: "/bildirimler", element: <Notifications /> },
      { path: "/populer", element: <Popular /> },
      { path: "/etiket/:tag", element: <Tag /> },
      { path: "/kesfet/:kind/:id", element: <Browse /> },
      { path: "/listeler", element: <Lists /> },
      { path: "/liste/:id", element: <ListPage /> },
      { path: "/liste/:id/katil/:code", element: <JoinList /> },
      { path: "/akis", element: <Feed /> },
      { path: "/uyeler", element: <Members /> },
      { path: "/ayarlar", element: <Settings /> },
      { path: "/inceleme/:id", element: <ReviewPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
