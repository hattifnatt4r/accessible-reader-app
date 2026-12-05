import { idbClear, idbGet, idbPut } from './idb';
import { cachePut, flushOutbox, post, refresh } from './query';

const objectUrls = new Map<string, string>();

export function getMediaKey(content: string) {
  const m = (content || '').match(/^\[(audio|image):([^:\]]+)/);
  return m ? { kind: m[1] as 'audio' | 'image', key: m[2] } : null;
}

export async function getMediaUrl(kind: 'audio' | 'image', key: string): Promise<string | null> {
  const known = objectUrls.get(key);
  if (known) return known;

  const stored = await idbGet<Blob>('media', key);
  if (stored) {
    const url = URL.createObjectURL(stored);
    objectUrls.set(key, url);
    return url;
  }

  const res = await post(`${kind}_url`, { key });
  const remoteUrl: string | null = res?.status === 'success' ? res.value?.[0]?.url || null : null;
  if (!remoteUrl) return null;
  try {
    const r = await fetch(remoteUrl);
    if (!r.ok) return remoteUrl;
    const blob = await r.blob();
    await idbPut('media', blob, key);
    const url = URL.createObjectURL(blob);
    objectUrls.set(key, url);
    return url;
  } catch {
    return remoteUrl;
  }
}

let syncing = false;

export async function syncAll() {
  if (syncing || !window.app?.getIsLoggedIn?.()) return;
  syncing = true;
  try {
    await flushOutbox();
    const myId = window.app.userInfo.id;
    const filesRes = await refresh('file_all', {});
    const files: any[] = filesRes?.value || [];
    for (const f of files) {
      await cachePut('file', { id: f.id }, { status: 'success', value: [f] });
    }
    for (const f of files.filter(f => f.is_chat)) {
      const entriesRes = await refresh('entry_list', { file_id: f.id });
      for (const e of entriesRes?.value || []) {
        const media = getMediaKey(e.content);
        if (media) await getMediaUrl(media.kind, media.key);
      }
      const otherId = f.person_1 === myId ? f.person_2 : f.person_1;
      if (otherId) {
        const personRes = await refresh('person_by_id', { id: otherId });
        const image = personRes?.value?.image_url;
        if (image?.startsWith('image/')) await getMediaUrl('image', image);
      }
    }
  } catch {
  } finally {
    syncing = false;
  }
}

export async function clearOfflineData() {
  await Promise.all([idbClear('cache'), idbClear('outbox'), idbClear('media')]);
  objectUrls.forEach(url => URL.revokeObjectURL(url));
  objectUrls.clear();
  window.app?.setPendingCount?.(0);
}

export async function onLogin(userId: number) {
  const prevId = localStorage.getItem('offlineUserId');
  if (prevId && prevId !== String(userId)) {
    await clearOfflineData();
  }
  localStorage.setItem('offlineUserId', String(userId));
  syncAll();
}

export async function onLogout() {
  await clearOfflineData();
  localStorage.removeItem('offlineUserId');
}

export function startOfflineSync() {
  window.addEventListener('online', () => syncAll());
  window.addEventListener('offline', () => window.app?.setNetworkState?.(true));
  setInterval(() => {
    if (window.app?.pendingCount || window.app?.isOffline) syncAll();
  }, 60000);
  navigator.storage?.persist?.().catch(() => {});
}
