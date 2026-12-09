import { idbDelete, idbGet, idbGetAll, idbPut } from './idb';

export function get() {

}

let getFetch = () => globalThis.fetch;

export type PostDataType = {
  success: boolean,
  message: boolean,
  value?: {[key:string] : any}[],
};

type Body = {[key:string] : any};
type OutboxItem = { id?: number, apiName: string, body: Body };

const CACHED_APIS = ['session', 'file_all', 'file', 'entry_list', 'person_by_id', 'contact_list'];
const QUEUED_APIS = ['file_upd', 'entry_add', 'entry_upd'];
const CACHE_WAIT_MS = 6000;
const REQUEST_TIMEOUT_MS = 20000;
const OFFLINE = { status: 'offline', value: [] };

class NetworkError extends Error {}

function setNetworkState(isOffline: boolean) {
  window.app?.setNetworkState?.(isOffline);
}

async function request(apiName: string, body: Body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await getFetch()(getURL(apiName), {
      method: 'POST',
      mode: 'cors',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    setNetworkState(true);
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
  }
  if ([502, 503, 504].includes(response.status)) {
    setNetworkState(true);
    throw new NetworkError();
  }
  setNetworkState(false);
  try {
    return { httpStatus: response.status, json: await response.json() };
  } catch {
    return { httpStatus: response.status, json: { status: 'error', message: response.statusText } };
  }
}

function cacheKey(apiName: string, body: Body) {
  const normalized = Object.keys(body).sort().map(k => [k, k === 'id' || k === 'file_id' ? Number(body[k]) : body[k]]);
  return apiName + '|' + JSON.stringify(normalized);
}

export async function cachePut(apiName: string, body: Body, res: any) {
  await idbPut('cache', res, cacheKey(apiName, body));
}

export async function refresh(apiName: string, body: Body) {
  const { json } = await request(apiName, body);
  if (json?.status === 'success') {
    await cachePut(apiName, body, json);
  } else {
    await idbDelete('cache', cacheKey(apiName, body));
  }
  return applyPending(apiName, body, json, await getOutbox());
}

async function postCached(apiName: string, body: Body) {
  const network = refresh(apiName, body);
  const cached = await idbGet<any>('cache', cacheKey(apiName, body));
  if (!cached) {
    try {
      return await network;
    } catch {
      return OFFLINE;
    }
  }
  const fromCache = async () => applyPending(apiName, body, cached, await getOutbox());
  const timeout = new Promise(resolve => setTimeout(resolve, CACHE_WAIT_MS)).then(fromCache);
  return Promise.race([network.catch(fromCache), timeout]);
}

function applyPending(apiName: string, body: Body, res: any, pending: OutboxItem[]) {
  if (res?.status !== 'success' || !pending.length) return res;
  let value: any[] = res.value || [];

  if (apiName === 'file' || apiName === 'file_all') {
    value = value.map(row => {
      const upd = pending.filter(i => i.apiName === 'file_upd' && Number(i.body.id) === row.id);
      return upd.reduce((r, i) => ({ ...r, ...i.body, id: row.id }), row);
    });
  }

  if (apiName === 'entry_list' && body.file_id) {
    const fileId = Number(body.file_id);
    value = value.map(entry => {
      const upd = pending.find(i => i.apiName === 'entry_upd' && Number(i.body.id) === entry.id);
      return upd ? { ...entry, content: upd.body.content } : entry;
    });
    pending
      .filter(i => i.apiName === 'entry_add' && Number(i.body.file_id) === fileId)
      .forEach(i => value.push({
        id: -(i.id || 0),
        file_id: fileId,
        person_id: window.app?.userInfo?.id,
        content: i.body.content,
        created_at: new Date().toISOString(),
      }));
  }

  return { ...res, value };
}

async function getOutbox() {
  return (await idbGetAll<OutboxItem>('outbox')) || [];
}

async function updatePendingCount() {
  window.app?.setPendingCount?.((await getOutbox()).length);
}

async function enqueue(apiName: string, body: Body, pending: OutboxItem[]) {
  let target: OutboxItem | undefined;
  let merged: Body = body;
  if (apiName === 'entry_upd' && Number(body.id) < 0) {
    target = pending.find(i => i.apiName === 'entry_add' && i.id === -Number(body.id));
    merged = { ...target?.body, content: body.content };
  } else if (apiName === 'file_upd' || apiName === 'entry_upd') {
    target = pending.find(i => i.apiName === apiName && Number(i.body.id) === Number(body.id));
    merged = { ...target?.body, ...body };
  }
  if (target) {
    await idbPut('outbox', { ...target, body: merged });
  } else {
    await idbPut('outbox', { apiName, body });
  }
  await updatePendingCount();
}

function newClientId() {
  return crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function postQueued(apiName: string, body: Body) {
  if (apiName === 'entry_add' && !body.client_id) {
    body = { ...body, client_id: newClientId() };
  }
  const pending = await getOutbox();
  const isTempEntry = apiName === 'entry_upd' && Number(body.id) < 0;
  if (isTempEntry && !pending.some(i => i.id === -Number(body.id))) {
    return { status: 'error', message: 'Message already sent, reload to edit' };
  }
  if (!pending.length && navigator.onLine) {
    try {
      return (await request(apiName, body)).json;
    } catch {}
  }
  await enqueue(apiName, body, pending);
  flushOutbox();
  return { status: 'success', value: [], queued: true };
}

let flushing: Promise<void> | null = null;

export function flushOutbox() {
  if (!flushing) {
    flushing = doFlush().finally(() => { flushing = null; });
  }
  return flushing;
}

async function doFlush() {
  const items = await getOutbox();
  let sent = 0;
  for (const item of items) {
    try {
      const { httpStatus, json } = await request(item.apiName, item.body);
      if (httpStatus === 401) break;
      if (json?.status !== 'success') console.warn('Outbox item rejected', item, json);
      await idbDelete('outbox', item.id!);
      sent++;
    } catch {
      break;
    }
  }
  await updatePendingCount();
  if (sent) window.dispatchEvent(new Event('outbox-flushed'));
}

export async function post(apiName : string, body : Body) {
  if (QUEUED_APIS.includes(apiName)) {
    return postQueued(apiName, body);
  }
  if (CACHED_APIS.includes(apiName) && !body.after_id) {
    return postCached(apiName, body);
  }
  try {
    return (await request(apiName, body)).json;
  } catch {
    return OFFLINE;
  }
}

export async function upload(apiName : string, formData: FormData, filename: string) {
  const url = getURL(apiName);
  const fetch = getFetch();

  const response = await fetch(url, {
    method: 'POST',
    mode: 'cors',
    credentials: 'include',
    body: formData,
    headers: {
      'Filename': filename,
    }
  });
  const result = await response.json();
  if (response.status === 401 && window.app) {
    window.app.setSession(null);
  }

  return result;
}

function getURL(apiName : string) {
  const { apiUrl } = window.apiConfig || {};

  return apiUrl + apiName;
}
