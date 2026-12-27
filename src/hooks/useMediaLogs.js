import { getMediaLogs } from "../services/social";
import { useAsync } from "./useAsync";

// Bir film ya da dizi için tüm üyelerin günlük kayıtları
export function useMediaLogs(media) {
  return useAsync(() => (media ? getMediaLogs(media) : []), [media?.media_type, media?.id]);
}
