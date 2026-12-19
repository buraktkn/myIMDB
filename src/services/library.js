import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export const STATUSES = ["İzlenecek", "İzleniyor", "İzlendi"];

// TMDB'de bir film ile bir dizi aynı ID'ye sahip olabildiği için tür de anahtara dahil.
export const mediaKey = ({ media_type, id }) => `${media_type}_${id}`;

const libraryRef = (uid) => collection(db, "users", uid, "library");
const itemRef = (uid, docId) => doc(db, "users", uid, "library", docId);

export const subscribeLibrary = (uid, onItems, onError) =>
  onSnapshot(
    libraryRef(uid),
    (snapshot) =>
      onItems(snapshot.docs.map((d) => ({ ...d.data(), docId: d.id }))),
    onError,
  );

// Kayıt zaten varsa dokunmaz; böylece puan, durum ve not korunur.
export const addItem = (uid, media) => {
  const ref = itemRef(uid, mediaKey(media));
  return runTransaction(db, async (transaction) => {
    const existing = await transaction.get(ref);
    if (existing.exists()) return false;
    transaction.set(ref, {
      ...media,
      addedAt: new Date(),
      status: STATUSES[0],
      rating: 0,
      personalNote: "",
    });
    return true;
  });
};

export const updateItem = (uid, docId, changes) =>
  updateDoc(itemRef(uid, docId), changes);

export const removeItem = (uid, docId) => deleteDoc(itemRef(uid, docId));

export const restoreItem = (uid, { docId, ...data }) =>
  setDoc(itemRef(uid, docId), data);
