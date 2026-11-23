import AsyncStorage from "@react-native-async-storage/async-storage";
import { accountRetired } from "@/lib/account/deviceData";

const epochs = new Map<string, number>();
const blocked = new Set<string>();
const writes = new Map<string, Promise<unknown>>();
export const privateEpoch = (owner: string) => epochs.get(owner) ?? 0;
export const privateWriteAllowed = (owner: string, epoch: number) => !blocked.has(owner) && !accountRetired(owner) && privateEpoch(owner) === epoch;
export function blockPrivateCache(owner: string) { blocked.add(owner); epochs.set(owner, privateEpoch(owner) + 1); }
export function allowPrivateCache(owner: string) { blocked.delete(owner); }
export async function drainPrivateWrites(owner: string) { await writes.get(owner)?.catch(() => undefined); }
export function privateWrite(owner: string, epoch: number, write: () => Promise<unknown>) {
  const pending = (writes.get(owner) ?? Promise.resolve()).catch(() => undefined).then(() => privateWriteAllowed(owner, epoch) ? write() : undefined);
  writes.set(owner, pending);
  return pending;
}
export type DeviceCopy<T> = { version: 1; owner: string; checkedAt: string; value: T };
export const privateKey = (owner: string, kind: string) => "cv-library-v1:" + owner + ":" + kind;
export async function readPrivateCopy<T>(owner: string, kind: string): Promise<DeviceCopy<T> | null> {
  if (!privateWriteAllowed(owner, privateEpoch(owner))) return null;
  try {
    const raw = await AsyncStorage.getItem(privateKey(owner, kind));
    const copy = raw ? JSON.parse(raw) as DeviceCopy<T> : null;
    return copy?.version === 1 && copy.owner === owner && typeof copy.checkedAt === "string" ? copy : null;
  } catch { return null; }
}
export async function savePrivateCopy<T>(owner: string, kind: string, value: T, epoch = privateEpoch(owner)) {
  const copy: DeviceCopy<T> = {version: 1, owner, value, checkedAt: new Date().toISOString()};
  await privateWrite(owner, epoch, () => AsyncStorage.setItem(privateKey(owner, kind), JSON.stringify(copy)));
}
export async function hasPendingEditorEdits(owner: string) {
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith("cv-editor-v1:" + owner + ":"));
  const items = await AsyncStorage.multiGet(keys);
  return items.some(([, raw]) => {
    if (!raw) return false;
    try { const item = JSON.parse(raw); return !!(item.dirty || item.pending || item.layoutDraftDirty || item.conflict); }
    catch { return true; }
  });
}

export async function updatePrivateCopy<T>(owner:string,kind:string,update:(value:T|null)=>T,epoch=privateEpoch(owner)) {
  await privateWrite(owner,epoch,async()=>{
    const previous=await readPrivateCopy<T>(owner,kind);
    if(!privateWriteAllowed(owner,epoch))return;
    const copy:DeviceCopy<T>={version:1,owner,checkedAt:new Date().toISOString(),value:update(previous?.value ?? null)};
    await AsyncStorage.setItem(privateKey(owner,kind),JSON.stringify(copy));
  });
}
