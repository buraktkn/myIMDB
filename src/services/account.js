import { deleteUser, reauthenticateWithPopup } from "firebase/auth";
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db, googleProvider } from "./firebase";
import { mediaKey } from "./library";
import { fetchTmdb, toMedia } from "./tmdb";
import { authorOf, cleanTags, getMyLists, getUserLogs, leaveList, setLike, slimMedia } from "./social";

export const saveProfileFields = (uid, changes) =>
  updateDoc(doc(db, "profiles", uid), { ...changes, updatedAt: serverTimestamp() });

// --- CSV ---

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [header = [], ...body] = rows.filter((r) => r.some((c) => c.trim()));
  const keys = header.map((h) => h.replace(/^\uFEFF/, "").trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const toCsv = (rows) => {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
};

// --- İçe aktarma (Letterboxd ve IMDb dışa aktarım dosyaları) ---
// Her satır { title, year, imdb, type, rating(1–10), watchedOn, review, rewatch, tags, kind: "log" | "watchlist" }

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");

export function readExport(fileName, rows) {
  if (!rows.length) return { source: null, entries: [] };
  const cols = Object.keys(rows[0]);
  const has = (c) => cols.includes(c);
  const name = fileName.toLowerCase();

  // IMDb: Const sütunu
  if (has("Const")) {
    const watchlist = !has("Your Rating");
    const typeOf = (t = "") => (/tv (mini )?series/i.test(t) ? "tv" : /episode|video game|podcast/i.test(t) ? null : "movie");
    return {
      source: watchlist ? "IMDb izleme listesi" : "IMDb puanları",
      entries: rows
        .map((r) => ({
          title: r.Title,
          year: r.Year,
          imdb: r.Const,
          type: typeOf(r["Title Type"]),
          rating: Math.min(10, Math.round(Number(r["Your Rating"]) || 0)),
          watchedOn: isDate(r["Date Rated"]) ? r["Date Rated"] : isDate(r.Created) ? r.Created : "",
          kind: watchlist ? "watchlist" : "log",
        }))
        .filter((e) => e.type && e.imdb),
    };
  }
  // Letterboxd: Letterboxd URI sütunu
  if (has("Letterboxd URI") || has("Name")) {
    const watchlist = name.includes("watchlist");
    const source = watchlist
      ? "Letterboxd izleme listesi"
      : name.includes("diary")
        ? "Letterboxd günlüğü"
        : name.includes("review")
          ? "Letterboxd incelemeleri"
          : name.includes("rating")
            ? "Letterboxd puanları"
            : "Letterboxd izlenenler";
    return {
      source,
      entries: rows
        .filter((r) => r.Name)
        .map((r) => ({
          title: r.Name,
          year: r.Year,
          type: "movie",
          rating: Math.round((Number(r.Rating) || 0) * 2),
          watchedOn: isDate(r["Watched Date"]) ? r["Watched Date"] : isDate(r.Date) ? r.Date : "",
          review: r.Review || "",
          rewatch: /^yes$/i.test(r.Rewatch || ""),
          tags: (r.Tags || "").split(",").map((t) => t.trim()).filter(Boolean),
          kind: watchlist ? "watchlist" : "log",
        })),
    };
  }
  return { source: null, entries: [] };
}

// Aynı yapım birden çok dosyada (ör. diary + ratings) gelirse günlükteki kayıt yeter
export function mergeEntries(groups) {
  const out = [];
  const seen = new Set();
  const rank = (e) => (e.review ? 3 : e.watchedOn ? 2 : e.rating ? 1 : 0);
  groups
    .flat()
    .sort((a, b) => rank(b) - rank(a))
    .forEach((e) => {
      const key = `${e.kind}|${(e.imdb || `${e.title}|${e.year}`).toLowerCase()}|${e.kind === "log" && e.review ? e.watchedOn : ""}`;
      const loose = `${e.kind}|${(e.imdb || `${e.title}|${e.year}`).toLowerCase()}`;
      if (seen.has(key) || (!e.review && seen.has(loose))) return;
      seen.add(key);
      seen.add(loose);
      out.push(e);
    });
  return out;
}

async function match(entry) {
  if (entry.imdb) {
    const r = await fetchTmdb(`/find/${entry.imdb}?external_source=imdb_id`);
    const hit = entry.type === "tv" ? r.tv_results?.[0] : r.movie_results?.[0] ?? r.tv_results?.[0];
    if (!hit) return null;
    return toMedia(hit, hit.media_type ?? (r.movie_results?.[0] === hit ? "movie" : "tv"));
  }
  const q = encodeURIComponent(entry.title);
  let r = await fetchTmdb(`/search/movie?query=${q}${entry.year ? `&year=${entry.year}` : ""}`);
  if (!r.results?.length && entry.year) r = await fetchTmdb(`/search/movie?query=${q}`);
  const hit = r.results?.[0];
  return hit ? toMedia(hit, "movie") : null;
}

// onProgress(done, total, matched)
export async function matchEntries(entries, onProgress) {
  const results = new Array(entries.length);
  let next = 0;
  let done = 0;
  let matched = 0;
  const worker = async () => {
    while (next < entries.length) {
      const i = next++;
      try {
        results[i] = await match(entries[i]);
      } catch {
        results[i] = null;
      }
      done++;
      if (results[i]) matched++;
      if (done % 5 === 0 || done === entries.length) onProgress?.(done, entries.length, matched);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return entries.map((e, i) => ({ ...e, media: results[i] }));
}

const today = () => new Date().toISOString().slice(0, 10);

export async function importEntries(profile, uid, matched, libraryKeys, onProgress) {
  const rows = matched.filter((e) => e.media);
  let batch = writeBatch(db);
  let ops = 0;
  let done = 0;
  const flush = async () => {
    if (ops) await batch.commit();
    batch = writeBatch(db);
    ops = 0;
  };
  const library = new Map();
  for (const e of rows) {
    const key = mediaKey(e.media);
    if (e.kind === "log") {
      batch.set(doc(collection(db, "logs")), {
        ...authorOf(profile),
        media: slimMedia(e.media),
        mediaKey: key,
        rating: e.rating || 0,
        review: (e.review || "").slice(0, 5000),
        spoiler: false,
        liked: false,
        rewatch: Boolean(e.rewatch),
        watchedOn: e.watchedOn || today(),
        tags: cleanTags(e.tags),
        poster: null,
        likeCount: 0,
        imported: true,
        createdAt: serverTimestamp(),
      });
      ops++;
      const prev = library.get(key);
      library.set(key, { media: e.media, status: "İzlendi", rating: e.rating || prev?.rating || 0 });
    } else if (!library.has(key)) {
      library.set(key, { media: e.media, status: "İzlenecek", rating: 0 });
    }
    if (ops >= 400) await flush();
    onProgress?.(++done, rows.length);
  }
  for (const [key, item] of library) {
    // Kütüphanede zaten olan yapımın durumu ve notu korunur; sadece izlenenler güncellenir
    const exists = libraryKeys.has(key);
    if (exists && item.status !== "İzlendi") continue;
    const ref = doc(db, "users", uid, "library", key);
    if (exists) {
      batch.update(ref, { status: "İzlendi", ...(item.rating ? { rating: item.rating, ratingScale: 10 } : {}) });
    } else {
      batch.set(ref, {
        ...item.media,
        addedAt: new Date(),
        status: item.status,
        rating: item.rating,
        ratingScale: 10,
        personalNote: "",
      });
    }
    ops++;
    if (ops >= 400) await flush();
  }
  await flush();
  return { logs: rows.filter((e) => e.kind === "log").length, library: library.size };
}

// --- Dışa aktarma ---

const download = (name, text, type) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export async function exportData(profile, uid) {
  const [logs, lists, library, following, followers] = await Promise.all([
    getUserLogs(uid),
    getMyLists(uid),
    getDocs(collection(db, "users", uid, "library")).then((s) => s.docs.map((d) => d.data())),
    getDocs(query(collection(db, "follows"), where("follower", "==", uid))).then((s) => s.docs.map((d) => d.data().followed)),
    getDocs(query(collection(db, "follows"), where("followed", "==", uid))).then((s) => s.docs.map((d) => d.data().follower)),
  ]);
  const plain = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x?.toDate ? x.toDate().toISOString() : x)));
  const stamp = today();
  download(
    `myimdb-${profile?.username ?? uid}-${stamp}.json`,
    JSON.stringify(plain({ exportedAt: new Date().toISOString(), profile, library, logs, lists, following, followers }), null, 2),
    "application/json",
  );
  download(
    `myimdb-gunluk-${stamp}.csv`,
    toCsv(
      logs.map((l) => ({
        "Watched Date": l.watchedOn,
        Name: l.media.title,
        Year: l.media.year,
        Type: l.media.media_type === "movie" ? "Film" : "Dizi",
        TMDB: l.media.id,
        "Rating (10)": l.rating || "",
        Liked: l.liked ? "Yes" : "",
        Rewatch: l.rewatch ? "Yes" : "",
        Tags: (l.tags ?? []).join(", "),
        Review: l.review,
      })),
    ),
    "text/csv",
  );
  download(
    `myimdb-kutuphane-${stamp}.csv`,
    toCsv(library.map((i) => ({ Name: i.title, Year: i.year, Type: i.media_type, TMDB: i.id, Status: i.status, "Rating (10)": i.rating || "", Note: i.personalNote || "" }))),
    "text/csv",
  );
}

// --- Hesap silme ---
// Sırayla: kişinin beğenileri ve yorumları, günlüğü, listeleri, takipleri,
// bildirimleri, kütüphanesi, profili ve en son giriş hesabı silinir.

const chunked = async (refs, fn = (b, r) => b.delete(r)) => {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => fn(batch, r));
    await batch.commit();
  }
};

export async function deleteAccount(profile, uid, onStep) {
  const user = auth.currentUser;
  await reauthenticateWithPopup(user, googleProvider);

  onStep?.("Beğeniler ve yorumlar");
  const likes = await getDocs(query(collectionGroup(db, "likes"), where("uid", "==", uid))).catch(() => null);
  for (const d of likes?.docs ?? []) {
    const parent = d.ref.parent.parent;
    await setLike(parent.parent.id, parent.id, uid, false).catch(() => deleteDoc(d.ref).catch(() => {}));
  }
  const comments = await getDocs(query(collectionGroup(db, "comments"), where("uid", "==", uid))).catch(() => null);
  await chunked((comments?.docs ?? []).map((d) => d.ref)).catch(() => {});

  onStep?.("Günlük ve incelemeler");
  const logs = await getUserLogs(uid);
  for (const log of logs) {
    const sub = await getDocs(collection(db, "logs", log.id, "comments"));
    await chunked(sub.docs.map((d) => d.ref));
  }
  await chunked(logs.map((l) => doc(db, "logs", l.id)));

  onStep?.("Listeler");
  for (const list of await getMyLists(uid)) {
    if (list.ownerId === uid) {
      const [sub, inv] = await Promise.all([
        getDocs(collection(db, "lists", list.id, "comments")),
        getDocs(collection(db, "lists", list.id, "invites")).catch(() => ({ docs: [] })),
      ]);
      await chunked([...sub.docs, ...inv.docs].map((d) => d.ref));
      await deleteDoc(doc(db, "lists", list.id));
    } else {
      await leaveList(list.id, uid);
    }
  }

  onStep?.("Takipler, engeller ve bildirimler");
  const [f1, f2, blocks, notes] = await Promise.all([
    getDocs(query(collection(db, "follows"), where("follower", "==", uid))),
    getDocs(query(collection(db, "follows"), where("followed", "==", uid))),
    getDocs(query(collection(db, "blocks"), where("blocker", "==", uid))),
    getDocs(query(collection(db, "notifications"), where("to", "==", uid))),
  ]);
  await chunked([...f1.docs, ...f2.docs, ...blocks.docs, ...notes.docs].map((d) => d.ref));

  onStep?.("Kütüphane ve profil");
  const library = await getDocs(collection(db, "users", uid, "library"));
  await chunked(library.docs.map((d) => d.ref));
  await deleteDoc(doc(db, "watchlists", uid)).catch(() => {});
  const batch = writeBatch(db);
  if (profile?.username) batch.delete(doc(db, "usernames", profile.username));
  batch.delete(doc(db, "profiles", uid));
  await batch.commit();

  onStep?.("Giriş hesabı");
  await deleteUser(user);
}

