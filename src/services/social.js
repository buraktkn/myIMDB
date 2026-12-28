import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAt,
  endAt,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { mediaKey } from "./library";

// --- Ortak yardımcılar ---

const withId = (snap) => ({ ...snap.data(), id: snap.id });
const byNewest = (field) => (a, b) =>
  (b[field]?.toMillis?.() ?? 0) - (a[field]?.toMillis?.() ?? 0);

// Afiş ve başlık kartlarda tekrar istek atmadan gösterilsin diye saklanır.
export const slimMedia = ({ id, media_type, title, poster_path, year }) => ({
  id,
  media_type,
  title,
  poster_path: poster_path ?? null,
  year: year ?? "",
});

export const today = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// "#Yılbaşı Filmleri" → "yılbaşı-filmleri"; en fazla 10 etiket
export const normalizeTag = (tag) =>
  tag
    .toLocaleLowerCase("tr")
    .replace(/^#+/, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}_-]/gu, "")
    .slice(0, 30);
export const cleanTags = (tags = []) => [...new Set(tags.map(normalizeTag).filter(Boolean))].slice(0, 10);

const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(36).padStart(2, "0"),
  )
    .join("")
    .slice(0, 20);

// --- Profiller ve kullanıcı adları ---

export const USERNAME_RULE = /^[a-z0-9_.]{3,20}$/;

export const suggestUsername = (name = "") =>
  name
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9_.]/g, "")
    .slice(0, 20) || "sinefil";

const profileRef = (uid) => doc(db, "profiles", uid);
const usernameRef = (name) => doc(db, "usernames", name);

export const subscribeProfile = (uid, onProfile, onError) =>
  onSnapshot(
    profileRef(uid),
    (snap) => onProfile(snap.exists() ? withId(snap) : null),
    onError,
  );

export const getProfile = async (uid) => {
  const snap = await getDoc(profileRef(uid));
  return snap.exists() ? withId(snap) : null;
};

export const getProfileByUsername = async (username) => {
  const snap = await getDoc(usernameRef(username.toLowerCase()));
  if (!snap.exists()) return null;
  return getProfile(snap.data().uid);
};

export const isUsernameFree = async (username) =>
  !(await getDoc(usernameRef(username))).exists();

// Kullanıcı adı ilk kez alınırken ya da değişirken eskisi serbest bırakılır.
export const saveProfile = async (uid, current, changes) => {
  const batch = writeBatch(db);
  const username = changes.username ?? current?.username;
  if (!current || current.username !== username) {
    batch.set(usernameRef(username), { uid });
    if (current?.username) batch.delete(usernameRef(current.username));
  }
  batch.set(
    profileRef(uid),
    {
      favorites: [],
      bio: "",
      ...(current ? {} : { createdAt: serverTimestamp() }),
      ...changes,
      username,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  await batch.commit();
};

export const saveFavorites = (uid, favorites) =>
  updateDoc(profileRef(uid), {
    favorites: favorites.slice(0, 10).map(slimMedia),
    updatedAt: serverTimestamp(),
  });

export const searchMembers = async (text) => {
  const prefix = text.trim().toLowerCase();
  if (!prefix) return [];
  const snap = await getDocs(
    query(
      collection(db, "usernames"),
      orderBy(documentId()),
      startAt(prefix),
      endAt(`${prefix}\uf8ff`),
      limit(12),
    ),
  );
  const profiles = await Promise.all(snap.docs.map((d) => getProfile(d.data().uid)));
  return profiles.filter(Boolean);
};

// Yazarın adı ve fotoğrafı her kayda kopyalanır; listelerde ayrıca istek gerekmez.
export const authorOf = (profile) => ({
  uid: profile.id,
  username: profile.username,
  displayName: profile.displayName || profile.username,
  photoURL: profile.photoURL || null,
});

// --- Takip ---

const followRef = (from, to) => doc(db, "follows", `${from}_${to}`);

export const isFollowing = async (from, to) =>
  (await getDoc(followRef(from, to))).exists();

export const follow = async (from, to, profile) => {
  await setDoc(followRef(from, to), { follower: from, followed: to, createdAt: serverTimestamp() });
  if (profile) notify(profile, to, "follow", {}, to);
};

export const unfollow = (from, to) => deleteDoc(followRef(from, to));

export const getFollowing = async (uid) =>
  (await getDocs(query(collection(db, "follows"), where("follower", "==", uid)))).docs.map(
    (d) => d.data().followed,
  );

export const getFollowers = async (uid) =>
  (await getDocs(query(collection(db, "follows"), where("followed", "==", uid)))).docs.map(
    (d) => d.data().follower,
  );

// --- Günlük (izleme kayıtları ve incelemeler) ---

const logsRef = collection(db, "logs");

export const createLog = (profile, media, entry) =>
  addDoc(logsRef, {
    ...authorOf(profile),
    media: slimMedia(media),
    mediaKey: mediaKey(media),
    rating: entry.rating || 0,
    review: entry.review?.trim() || "",
    spoiler: Boolean(entry.spoiler),
    liked: Boolean(entry.liked),
    rewatch: Boolean(entry.rewatch),
    watchedOn: entry.watchedOn || today(),
    tags: cleanTags(entry.tags),
    poster: entry.poster || null,
    likeCount: 0,
    createdAt: serverTimestamp(),
  });

export const updateLog = (id, entry) =>
  updateDoc(doc(db, "logs", id), {
    rating: entry.rating || 0,
    review: entry.review?.trim() || "",
    spoiler: Boolean(entry.spoiler),
    liked: Boolean(entry.liked),
    rewatch: Boolean(entry.rewatch),
    watchedOn: entry.watchedOn,
    tags: cleanTags(entry.tags),
    poster: entry.poster || null,
  });

export const deleteLog = (id) => deleteDoc(doc(db, "logs", id));

export const getLog = async (id) => {
  const snap = await getDoc(doc(db, "logs", id));
  return snap.exists() ? withId(snap) : null;
};

const byWatched = (a, b) =>
  (b.watchedOn || "").localeCompare(a.watchedOn || "") || byNewest("createdAt")(a, b);

export const getUserLogs = async (uid) =>
  (await getDocs(query(logsRef, where("uid", "==", uid)))).docs.map(withId).sort(byWatched);

export const getMediaLogs = async (media) =>
  (await getDocs(query(logsRef, where("mediaKey", "==", mediaKey(media)), limit(200))))
    .docs.map(withId)
    .sort(byNewest("createdAt"));

// Takip edilenlerin son kayıtları; her kişi için ayrı sorgu, sonra birleştirme.
export const getFeed = async (uids) => {
  const chunks = await Promise.all(
    uids.slice(0, 40).map(async (uid) =>
      (await getDocs(query(logsRef, where("uid", "==", uid), limit(60))))
        .docs.map(withId)
        .sort(byNewest("createdAt"))
        .slice(0, 15),
    ),
  );
  return chunks.flat().sort(byNewest("createdAt")).slice(0, 80);
};

// Son 7 günün kayıtları: popüler incelemeler ve haftanın en çok izlenenleri
export const getWeekLogs = async () => {
  const since = Timestamp.fromMillis(Date.now() - 7 * 86400000);
  return (await getDocs(query(logsRef, where("createdAt", ">=", since), orderBy("createdAt", "desc"), limit(500))))
    .docs.map(withId);
};

export const getTaggedLogs = async (tag) =>
  (await getDocs(query(logsRef, where("tags", "array-contains", tag), limit(100))))
    .docs.map(withId)
    .sort(byNewest("createdAt"));

export const getRecentReviews = async () =>
  (await getDocs(query(logsRef, orderBy("createdAt", "desc"), limit(60))))
    .docs.map(withId)
    .filter((log) => log.review);

// --- Beğeni ve yorum (günlük kayıtları ve listeler için ortak) ---

const parentRef = (kind, id) => doc(db, kind, id);

export const hasLiked = async (kind, id, uid) =>
  (await getDoc(doc(db, kind, id, "likes", uid))).exists();

export const setLike = async (kind, id, uid, liked, notice) => {
  const batch = writeBatch(db);
  const likeRef = doc(db, kind, id, "likes", uid);
  if (liked) batch.set(likeRef, { uid, createdAt: serverTimestamp() });
  else batch.delete(likeRef);
  batch.update(parentRef(kind, id), { likeCount: increment(liked ? 1 : -1) });
  await batch.commit();
  // notice: { profile, to, title }
  if (liked && notice?.profile) notify(notice.profile, notice.to, "like", { kind, id, title: notice.title || "" }, id);
};

export const subscribeComments = (kind, id, onComments, onError) =>
  onSnapshot(
    query(collection(db, kind, id, "comments"), orderBy("createdAt")),
    (snap) => onComments(snap.docs.map(withId)),
    onError,
  );

// notice: { to, title } içerik sahibine bildirim
export const addComment = async (kind, id, profile, text, notice) => {
  const ref = await addDoc(collection(db, kind, id, "comments"), {
    ...authorOf(profile),
    text: text.trim(),
    createdAt: serverTimestamp(),
  });
  const target = { kind, id, commentId: ref.id, title: notice?.title || "" };
  if (notice?.to) notify(profile, notice.to, "comment", target);
  notifyMentions(profile, text, target).catch(() => {});
  return ref;
};

export const deleteComment = (kind, id, commentId) =>
  deleteDoc(doc(db, kind, id, "comments", commentId));

export const countComments = async (kind, id) =>
  (await getCountFromServer(collection(db, kind, id, "comments"))).data().count;

// --- Listeler ---

export const VISIBILITY = {
  public: "Herkese açık",
  link: "Bağlantıya sahip olanlar",
  private: "Sadece ben ve ortaklarım",
};

const listsRef = collection(db, "lists");
const listRef = (id) => doc(db, "lists", id);
const member = (profile) => ({
  username: profile.username,
  displayName: profile.displayName || profile.username,
  photoURL: profile.photoURL || null,
});

export const createList = async (profile, { title, description, ranked, visibility, tags = [], items = [] }) => {
  const ref = await addDoc(listsRef, {
    ownerId: profile.id,
    editors: [profile.id],
    members: { [profile.id]: member(profile) },
    title: title.trim(),
    description: description?.trim() || "",
    ranked: Boolean(ranked),
    visibility,
    items,
    itemKeys: items.map((i) => i.key),
    itemCount: items.length,
    tags: cleanTags(tags),
    likeCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const subscribeList = (id, onList, onError) =>
  onSnapshot(listRef(id), (snap) => onList(snap.exists() ? withId(snap) : null), onError);

export const saveListItems = (id, items) =>
  updateDoc(listRef(id), {
    items,
    itemKeys: items.map((i) => i.key),
    itemCount: items.length,
    updatedAt: serverTimestamp(),
  });

export const saveListDetails = (id, changes) =>
  updateDoc(listRef(id), { ...changes, updatedAt: serverTimestamp() });

export const deleteList = (id) => deleteDoc(listRef(id));

// Ortak puan: her ortak her yapıma 1–10 verir. Alan alan yazıldığı için
// aynı anda puan verenler birbirinin puanını ezmez. value 0 ise puan silinir.
export const rateListItem = (listId, key, uid, value) =>
  updateDoc(listRef(listId), {
    [`ratings.${key}.${uid}`]: value ? value : deleteField(),
  });

// { ortalama, sayı } ya da puan yoksa null
export const averageOf = (scores) => {
  const values = Object.values(scores ?? {}).filter((v) => v > 0);
  if (!values.length) return null;
  return { avg: values.reduce((a, b) => a + b, 0) / values.length, count: values.length };
};

export const listItem = (media, uid, note = "") => ({
  ...slimMedia(media),
  key: mediaKey(media),
  note,
  addedBy: uid,
});

export const getMyLists = async (uid) =>
  (await getDocs(query(listsRef, where("editors", "array-contains", uid))))
    .docs.map(withId)
    .sort(byNewest("updatedAt"));

// Bir yapımın geçtiği herkese açık listeler
export const getListsWith = async (key) =>
  (await getDocs(query(listsRef, where("visibility", "==", "public"), where("itemKeys", "array-contains", key), limit(50))))
    .docs.map(withId)
    .sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));

export const getTaggedLists = async (tag) =>
  (await getDocs(query(listsRef, where("visibility", "==", "public"), where("tags", "array-contains", tag), limit(50))))
    .docs.map(withId)
    .sort(byNewest("updatedAt"));

export const getPublicLists = async (ownerId) => {
  const conditions = [where("visibility", "==", "public")];
  if (ownerId) conditions.push(where("ownerId", "==", ownerId));
  return (await getDocs(query(listsRef, ...conditions, limit(100))))
    .docs.map(withId)
    .sort(byNewest("updatedAt"));
};

// Ortak düzenleme: davet bağlantısındaki kod listenin alt koleksiyonunda saklanır.
export const createInvite = async (list, profile) => {
  const code = randomCode();
  await setDoc(doc(db, "lists", list.id, "invites", code), {
    title: list.title,
    from: profile.displayName || profile.username,
    createdBy: profile.id,
    createdAt: serverTimestamp(),
  });
  return code;
};

export const getInvite = async (listId, code) => {
  const snap = await getDoc(doc(db, "lists", listId, "invites", code));
  return snap.exists() ? snap.data() : null;
};

// Davet bağlantısı tek kullanımlıktır: katılırken davet silinir.
export const joinList = (listId, code, profile) => {
  const batch = writeBatch(db);
  batch.update(listRef(listId), {
    editors: arrayUnion(profile.id),
    [`members.${profile.id}`]: member(profile),
    joinCode: code,
  });
  batch.delete(doc(db, "lists", listId, "invites", code));
  return batch.commit();
};

export const notifyJoined = async (profile, listId) => {
  const snap = await getDoc(listRef(listId));
  if (!snap.exists()) return;
  const list = snap.data();
  await notify(profile, list.ownerId, "join", { kind: "lists", id: listId, title: list.title }, listId);
};

export const leaveList = (listId, uid) =>
  updateDoc(listRef(listId), {
    editors: arrayRemove(uid),
    [`members.${uid}`]: deleteField(),
  });

export const removeEditor = leaveList;

// --- Bildirimler ---
// Her bildirim, kuralların doğruladığı gerçek bir işleme dayanır (takip, beğeni,
// yorum, katılma). Aynı beğeni/takip için tek bildirim: kimlik sabittir.

const notificationsRef = collection(db, "notifications");

const sendNotification = async (id, data) => {
  try {
    const ref = id ? doc(db, "notifications", id) : doc(notificationsRef);
    await setDoc(ref, { ...data, read: false, createdAt: serverTimestamp() });
  } catch {
    // Engellenmiş ya da zaten bildirilmiş: sessizce geç
  }
};

export const notify = (profile, to, type, target = {}, key = "") => {
  if (!profile || !to || to === profile.id) return Promise.resolve();
  const id = key ? `${type}_${profile.id}_${key}` : null;
  return sendNotification(id, { to, type, from: authorOf(profile), target });
};

export const subscribeNotifications = (uid, onItems, onError) =>
  onSnapshot(
    query(notificationsRef, where("to", "==", uid), limit(200)),
    (snap) => onItems(snap.docs.map(withId).sort(byNewest("createdAt"))),
    onError,
  );

export const markNotificationsRead = async (items) => {
  const unread = items.filter((n) => !n.read).slice(0, 450);
  if (!unread.length) return;
  const batch = writeBatch(db);
  unread.forEach((n) => batch.update(doc(db, "notifications", n.id), { read: true }));
  await batch.commit();
};

export const deleteNotification = (id) => deleteDoc(doc(db, "notifications", id));

// Metindeki @kullanıcıadı'ları bulur (en fazla 5)
export const findMentions = (text = "") =>
  [...new Set([...text.matchAll(/(^|[^\w.])@([a-z0-9_.]{3,20})/gi)].map((m) => m[2].toLowerCase()))].slice(0, 5);

export const notifyMentions = async (profile, text, target) => {
  const names = findMentions(text).filter((n) => n !== profile.username);
  await Promise.all(
    names.map(async (name) => {
      const snap = await getDoc(usernameRef(name)).catch(() => null);
      if (snap?.exists()) await notify(profile, snap.data().uid, "mention", target);
    }),
  );
};

// --- Engelleme ve şikâyet ---

const blockRef = (from, to) => doc(db, "blocks", `${from}_${to}`);

export const subscribeBlocks = (uid, onUids, onError) =>
  onSnapshot(
    query(collection(db, "blocks"), where("blocker", "==", uid)),
    (snap) => onUids(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
    onError,
  );

// Engellenince iki yöndeki takip de kalkar
export const block = async (me, other) => {
  const batch = writeBatch(db);
  batch.set(blockRef(me, other.id), {
    blocker: me,
    blocked: other.id,
    username: other.username,
    displayName: other.displayName || other.username,
    photoURL: other.photoURL || null,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  await Promise.all([unfollow(me, other.id), unfollow(other.id, me)].map((p) => p.catch(() => {})));
};

export const unblock = (me, otherId) => deleteDoc(blockRef(me, otherId));

export const REPORT_REASONS = [
  "Spam ya da reklam",
  "Hakaret, nefret söylemi ya da taciz",
  "Uygunsuz içerik",
  "Spoiler uyarısı olmadan sürpriz bozuyor",
  "Diğer",
];

export const report = (uid, { kind, id, path, reason, note }) =>
  addDoc(collection(db, "reports"), {
    by: uid,
    kind,
    targetId: id,
    path,
    reason,
    note: (note || "").trim().slice(0, 500),
    createdAt: serverTimestamp(),
  });

// --- Herkese açık izleme listesi ---
// Kütüphane gizli kalır; "İzlenecek"ler profil ayarı açıksa ayrı bir belgeye kopyalanır.

const watchlistRef = (uid) => doc(db, "watchlists", uid);

export const saveWatchlist = (uid, items) =>
  setDoc(watchlistRef(uid), { items: items.slice(0, 1000).map(slimMedia), updatedAt: serverTimestamp() });

export const clearWatchlist = (uid) => deleteDoc(watchlistRef(uid)).catch(() => {});

export const getWatchlist = async (uid) => {
  const snap = await getDoc(watchlistRef(uid));
  return snap.exists() ? snap.data().items ?? [] : [];
};
