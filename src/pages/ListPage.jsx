import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth, useProfile, useToast } from "../context/contexts";
import {
  createInvite,
  deleteList,
  leaveList,
  listItem,
  averageOf,
  rateListItem,
  removeEditor,
  saveListDetails,
  saveListItems,
  cleanTags,
  subscribeList,
  VISIBILITY,
} from "../services/social";
import Avatar from "../components/Avatar";
import Dialog from "../components/Dialog";
import Comments from "../components/social/Comments";
import LikeButton from "../components/social/LikeButton";
import MediaPicker from "../components/social/MediaPicker";
import SortableItems from "../components/social/SortableItems";
import Poster from "../components/Poster";
import ShareButton from "../components/social/ShareButton";
import ListProgress from "../components/social/ListProgress";
import ReportButton from "../components/social/ReportButton";
import TagInput, { TagChips } from "../components/social/TagInput";

function DetailsForm({ list, isOwner, onDone }) {
  const showToast = useToast();
  const [form, setForm] = useState({
    title: list.title,
    description: list.description || "",
    ranked: list.ranked,
    visibility: list.visibility,
    tags: list.tags ?? [],
  });
  const set = (c) => setForm((f) => ({ ...f, ...c }));

  const save = async (e) => {
    e.preventDefault();
    try {
      const changes = { title: form.title.trim(), description: form.description.trim(), ranked: form.ranked, tags: cleanTags(form.tags) };
      if (isOwner) changes.visibility = form.visibility;
      await saveListDetails(list.id, changes);
      onDone();
    } catch (error) {
      console.error(error);
      showToast("Liste kaydedilemedi.", { type: "error" });
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <ListFields form={form} set={set} canChangeVisibility={isOwner} />
      <button className="btn-isik w-full">Kaydet</button>
    </form>
  );
}

export function ListFields({ form, set, canChangeVisibility = true }) {
  return (
    <>
      <label className="block space-y-1.5">
        <span className="text-sm font-bold">Liste adı</span>
        <input
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          maxLength={100}
          required
          className="field w-full px-3 py-3"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-bold">Açıklama</span>
        <textarea
          value={form.description}
          onChange={(e) => set({ description: e.target.value })}
          maxLength={1000}
          rows={3}
          className="field w-full p-3 text-sm"
        />
      </label>
      <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
        <input
          type="checkbox"
          checked={form.ranked}
          onChange={(e) => set({ ranked: e.target.checked })}
          className="accent-isik w-4 h-4"
        />
        Sıralı liste (1, 2, 3… numaralı)
      </label>
      <TagInput value={form.tags ?? []} onChange={(tags) => set({ tags })} />
      {canChangeVisibility && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-bold mb-1">Kimler görebilir?</legend>
          {Object.entries(VISIBILITY).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name="visibility"
                value={value}
                checked={form.visibility === value}
                onChange={() => set({ visibility: value })}
                className="accent-isik"
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
    </>
  );
}

function Collaborators({ list, isOwner, uid }) {
  const { profile } = useProfile();
  const showToast = useToast();
  const navigate = useNavigate();
  const [link, setLink] = useState("");
  const people = Object.entries(list.members ?? {}).map(([id, m]) => ({ id, ...m }));

  const invite = async () => {
    try {
      const code = await createInvite(list, profile);
      setLink(`${window.location.origin}/liste/${list.id}/katil/${code}`);
    } catch (error) {
      console.error(error);
      showToast("Davet bağlantısı oluşturulamadı.", { type: "error" });
    }
  };

  const leave = async () => {
    await leaveList(list.id, uid);
    showToast("Listeden ayrıldın.");
    navigate("/listeler");
  };

  return (
    <div className="space-y-5">
      <ul className="space-y-3">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <Avatar person={p} size="w-9 h-9" />
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{p.displayName}</p>
              <p className="text-xs text-los">{p.id === list.ownerId ? "Liste sahibi" : "Ortak"}</p>
            </div>
            {isOwner && p.id !== list.ownerId && (
              <button onClick={() => removeEditor(list.id, p.id)} className="text-xs font-bold text-los hover:text-kadife">
                Çıkar
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="space-y-2">
        <p className="text-sm text-los">
          Her bağlantı tek kişiliktir: alan kişi giriş yapıp listeye ortak olarak katılır, film ekleyip sırayı değiştirebilir. Başka biri için yeni bağlantı oluştur.
        </p>
        {link ? (
          <>
          <div className="flex gap-2">
            <input readOnly value={link} onFocus={(e) => e.target.select()} className="field flex-1 px-3 py-2 text-xs" />
            <button
              onClick={() => navigator.clipboard.writeText(link).then(() => showToast("Bağlantı kopyalandı."))}
              className="btn-isik !px-4 !py-2 text-sm"
            >
              Kopyala
            </button>
          </div>
          <button onClick={invite} className="text-xs font-bold text-los hover:text-perde">+ Başka biri için yeni bağlantı</button>
          </>
        ) : (
          <button onClick={invite} className="btn-isik w-full">Davet bağlantısı oluştur</button>
        )}
      </div>
      {!isOwner && (
        <button onClick={leave} className="btn-cam w-full text-kadife">Listeden ayrıl</button>
      )}
    </div>
  );
}

export default function ListPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();
  const [list, setList] = useState(undefined);
  const [items, setItems] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [editing, setEditing] = useState(false);

  useEffect(
    () =>
      subscribeList(
        id,
        (l) => {
          setList(l);
          setItems(l?.items ?? []);
        },
        () => setList(null),
      ),
    [id],
  );

  if (list === undefined) {
    return (
      <div className="wrap pt-32 space-y-4" role="status" aria-label="Yükleniyor">
        <div className="skeleton h-16 w-2/3 rounded-xl" />
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    );
  }
  if (list === null) {
    return (
      <div className="wrap pt-40 text-center space-y-4">
        <h1 className="text-5xl">Liste bulunamadı</h1>
        <p className="text-los">Silinmiş ya da sadece sahibi ve ortaklarına açık olabilir.</p>
        <Link to="/listeler" className="btn-isik">Listelere dön</Link>
      </div>
    );
  }

  const uid = user?.uid;
  const isEditor = Boolean(uid && list.editors.includes(uid));
  const isOwner = uid === list.ownerId;
  const people = Object.entries(list.members ?? {}).map(([pid, m]) => ({ id: pid, ...m }));

  const changeItems = async (next) => {
    setItems(next);
    try {
      await saveListItems(list.id, next);
    } catch (error) {
      console.error(error);
      setItems(list.items);
      showToast("Liste kaydedilemedi.", { type: "error" });
    }
  };

  const rate = async (key, value) => {
    try {
      await rateListItem(list.id, key, uid, value);
    } catch (error) {
      console.error(error);
      showToast("Puan kaydedilemedi.", { type: "error" });
    }
  };

  const ratings = list.ratings ?? {};
  const hasRatings = Object.values(ratings).some((r) => averageOf(r));
  // Düzenleyebilen herkes (tek başına liste sahibi dahil) puan verebilir; puan varsa herkes görür
  const shared = people.length > 1;
  const scored = isEditor || hasRatings;
  const sortByScore = () =>
    changeItems(
      [...items].sort(
        (a, b) => (averageOf(ratings[b.key])?.avg ?? -1) - (averageOf(ratings[a.key])?.avg ?? -1),
      ),
    );

  const remove = async () => {
    await deleteList(list.id);
    showToast("Liste silindi.");
    navigate("/listeler");
  };

  return (
    <div className="wrap pt-28 sm:pt-36 pb-16 grid lg:grid-cols-[1fr_320px] gap-10">
      <div className="space-y-8 min-w-0">
        <header className="rise space-y-4">
          <div className="flex items-center gap-2 text-sm text-los">
            <span className="flex -space-x-2">
              {people.slice(0, 4).map((p) => (
                <Avatar key={p.id} person={p} size="w-7 h-7" />
              ))}
            </span>
            <span>
              {people.map((p) => p.displayName).join(", ")}
              {people.length > 1 && " · ortak liste"}
            </span>
          </div>
          <h1 className="text-5xl sm:text-7xl break-words">{list.title}</h1>
          {list.description && <p className="text-perde/85 max-w-2xl whitespace-pre-line">{list.description}</p>}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="chip-off !py-1">{items.length} yapım</span>
            {list.ranked && <span className="chip-off !py-1">Sıralı</span>}
            <span className="chip-off !py-1">{VISIBILITY[list.visibility]}</span>
            <LikeButton kind="lists" id={list.id} count={list.likeCount} ownerId={list.ownerId} title={list.title} className="ml-1" />
            {!isEditor && <ReportButton kind="list" id={list.id} path={`lists/${list.id}`} className="ml-auto" />}
          </div>
          {list.tags?.length > 0 && <TagChips tags={list.tags} />}
          <ListProgress keys={items.map((i) => i.key)} className="max-w-md" />
        </header>

        {isEditor && (
          <div className="bg-koltuk rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl">Listeye ekle</h2>
              <button onClick={() => setEditing((v) => !v)} className={editing ? "chip-on" : "chip-off"}>
                {editing ? "Düzenlemeyi bitir" : "Sırala ve düzenle"}
              </button>
            </div>
            <MediaPicker
              exclude={items.map((i) => i.key)}
              onPick={(media) => changeItems([...items, listItem(media, uid)])}
            />
          </div>
        )}

        {items.length === 0 ? (
          <p className="text-los text-center py-16 bg-koltuk/50 rounded-2xl">Bu liste henüz boş.</p>
        ) : list.ranked || editing || scored ? (
          <div className="space-y-3">
            {scored && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-los">
                <p>
                  {shared
                    ? "Sağdaki sayı ortakların verdiği puanların ortalaması."
                    : "Sağdaki sayı liste sahibinin verdiği puan."}
                  {isEditor && " Kendi puanını \"Puanın\" kutusundan ver."}
                </p>
                {isEditor && list.ranked && hasRatings && (
                  <button onClick={sortByScore} className="chip-off">
                    {shared ? "Ortak puana göre sırala" : "Puana göre sırala"}
                  </button>
                )}
              </div>
            )}
            <SortableItems
              items={items}
              ranked={list.ranked}
              editable={isEditor && editing}
              onChange={changeItems}
              onNote={(i, note) => changeItems(items.map((it, j) => (j === i ? { ...it, note } : it)))}
              ratings={scored ? ratings : undefined}
              shared={shared}
              members={list.members}
              myUid={uid}
              canRate={isEditor}
              onRate={rate}
            />
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
            {items.map((item) => (
              <Link key={item.key} to={`/${item.media_type}/${item.id}`} className="group space-y-2">
                <div className="tilt rounded-xl overflow-hidden">
                  <Poster path={item.poster_path} title={item.title} />
                </div>
                <p className="text-xs font-bold line-clamp-2 group-hover:text-isik">{item.title}</p>
                {item.note && <p className="text-xs text-los italic line-clamp-2">{item.note}</p>}
              </Link>
            ))}
          </div>
        )}

        <Comments kind="lists" id={list.id} ownerId={list.ownerId} title={list.title} />
      </div>

      <aside className="space-y-3 lg:pt-24">
        <ShareButton
          title={list.title}
          text={`${people[0]?.displayName ?? ""} myIMDB'de bir liste paylaştı: ${list.title}`}
          url={`${window.location.origin}/liste/${list.id}`}
          disabledReason={list.visibility === "private" ? "Bu liste özel: sadece sen ve ortakların görebiliyorsun." : ""}
          onMakeShareable={isOwner ? () => saveListDetails(list.id, { visibility: "link" }) : undefined}
        />
        {isEditor && (
          <>
            <button onClick={() => setDialog("people")} className="btn-cam w-full">
              Ortaklar ({people.length}) · Davet et
            </button>
            <button onClick={() => setDialog("details")} className="btn-cam w-full">Liste ayarları</button>
          </>
        )}
        {isOwner && (
          <button onClick={() => setDialog("delete")} className="btn-cam w-full text-kadife">Listeyi sil</button>
        )}
      </aside>

      <Dialog open={dialog === "details"} onClose={() => setDialog(null)} title="Liste ayarları">
        <DetailsForm list={list} isOwner={isOwner} onDone={() => setDialog(null)} />
      </Dialog>
      <Dialog open={dialog === "people"} onClose={() => setDialog(null)} title="Ortaklar">
        <Collaborators list={list} isOwner={isOwner} uid={uid} />
      </Dialog>
      <Dialog open={dialog === "delete"} onClose={() => setDialog(null)} title="Liste silinsin mi?">
        <p className="text-los">"{list.title}" ve yorumları kalıcı olarak silinir. Bu işlem geri alınamaz.</p>
        <div className="flex gap-3">
          <button onClick={() => setDialog(null)} className="btn-cam flex-1">Vazgeç</button>
          <button onClick={remove} className="btn flex-1 bg-kadife text-white">Sil</button>
        </div>
      </Dialog>
    </div>
  );
}
