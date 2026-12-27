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

export const follow = (from, to) =>
  setDoc(followRef(from, to), { follower: from, followed: to, createdAt: serverTimestamp() });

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

export const getRecentReviews = async () =>
  (await getDocs(query(logsRef, orderBy("createdAt", "desc"), limit(60))))
    .docs.map(withId)
    .filter((log) => log.review);

// --- Beğeni ve yorum (günlük kayıtları ve listeler için ortak) ---

const parentRef = (kind, id) => doc(db, kind, id);

export const hasLiked = async (kind, id, uid) =>
  (await getDoc(doc(db, kind, id, "likes", uid))).exists();

export const setLike = async (kind, id, uid, liked) => {
  const batch = writeBatch(db);
  const likeRef = doc(db, kind, id, "likes", uid);
  if (liked) batch.set(likeRef, { uid, createdAt: serverTimestamp() });
  else batch.delete(likeRef);
  batch.update(parentRef(kind, id), { likeCount: increment(liked ? 1 : -1) });
  await batch.commit();
};

export const subscribeComments = (kind, id, onComments, onError) =>
  onSnapshot(
    query(collection(db, kind, id, "comments"), orderBy("createdAt")),
    (snap) => onComments(snap.docs.map(withId)),
    onError,
  );

export const addComment = (kind, id, profile, text) =>
  addDoc(collection(db, kind, id, "comments"), {
    ...authorOf(profile),
    text: text.trim(),
    createdAt: serverTimestamp(),
  });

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

export const createList = async (profile, { title, description, ranked, visibility, items = [] }) => {
  const ref = await addDoc(listsRef, {
    ownerId: profile.id,
    editors: [profile.id],
    members: { [profile.id]: member(profile) },
    title: title.trim(),
    description: description?.trim() || "",
    ranked: Boolean(ranked),
    visibility,
    items,
    itemCount: items.length,
    likeCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const subscribeList = (id, onList, onError) =>
  onSnapshot(listRef(id), (snap) => onList(snap.exists() ? withId(snap) : null), onError);

export const saveListItems = (id, items) =>
  updateDoc(listRef(id), { items, itemCount: items.length, updatedAt: serverTimestamp() });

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

export const leaveList = (listId, uid) =>
  updateDoc(listRef(listId), {
    editors: arrayRemove(uid),
    [`members.${uid}`]: deleteField(),
  });

export const removeEditor = leaveList;
