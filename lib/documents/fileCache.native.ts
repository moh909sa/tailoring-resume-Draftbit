import * as FileSystem from "expo-file-system/legacy";
import * as Crypto from "expo-crypto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { checkedFileTarget, fileCacheKind, type FileTarget, type PrivateFile } from "./fileTypes";
import { privateEpoch, privateKey, privateWrite, privateWriteAllowed, readPrivateCopy } from "./privateCache";

type Stored = Omit<PrivateFile,"dispose"> & {size: number; md5: string};
const root = () => {
  if (!FileSystem.documentDirectory) throw new Error("Private file storage is unavailable on this device.");
  return FileSystem.documentDirectory + "cv-private-v1/";
};
export async function readDeviceFile(owner: string, kind: FileTarget["kind"], id: string, revision: number): Promise<PrivateFile | null> {
  checkedFileTarget({owner, id, revision});
  const epoch = privateEpoch(owner);
  const cached = await readPrivateCopy<Stored>(owner, fileCacheKind(kind,id,revision));
  if (!cached?.value.uri.startsWith(root() + owner + "/")) return null;
  const info = await FileSystem.getInfoAsync(cached.value.uri, {md5: true});
  if (!privateWriteAllowed(owner, epoch) || !info.exists || info.isDirectory || info.size !== cached.value.size || info.md5 !== cached.value.md5) return null;
  return {...cached.value, deviceCopy: true, dispose: async () => {}};
}
export async function retainDeviceFile(target: FileTarget, temporary: PrivateFile): Promise<PrivateFile> {
  checkedFileTarget(target);
  const epoch = privateEpoch(target.owner);
  const extension = target.mime === "application/pdf" ? ".pdf" : ".docx";
  const directory = `${root()}${target.owner}/${target.kind}/${target.id}/`;
  const uri = directory + target.revision + extension;
  let retained: PrivateFile | null = null;
  await privateWrite(target.owner, epoch, async () => {
    await FileSystem.makeDirectoryAsync(directory, {intermediates: true});
    await FileSystem.copyAsync({from: temporary.uri, to: uri});
    const info = await FileSystem.getInfoAsync(uri, {md5: true});
    if (!info.exists || info.isDirectory || !info.md5 || (target.size !== undefined && info.size !== target.size)) throw new Error("The saved file could not be verified.");
    const stored: Stored = {uri, filename: target.filename, mime: target.mime, revision: target.revision, pageCount: target.pageCount, size: info.size, md5: info.md5};
    if (!privateWriteAllowed(target.owner, epoch)) return;
    await AsyncStorage.setItem(privateKey(target.owner,fileCacheKind(target.kind,target.id,target.revision)), JSON.stringify({version:1,owner:target.owner,checkedAt:new Date().toISOString(),value:stored}));
    retained = {...stored, dispose: async () => {}};
  });
  if (!retained) throw new Error("Your account changed. Reopen your saved file.");
  await temporary.dispose();
  return retained;
}
export async function downloadPrivateFile(target: FileTarget, url: string, signal: AbortSignal): Promise<PrivateFile> {
  if (!FileSystem.cacheDirectory) throw new Error("File storage is unavailable.");
  const directory = FileSystem.cacheDirectory + "cv-preview-" + Crypto.randomUUID() + "/";
  const uri = directory + (target.mime === "application/pdf" ? "document.pdf" : "document.docx");
  const dispose = () => FileSystem.deleteAsync(directory,{idempotent:true});
  await FileSystem.makeDirectoryAsync(directory,{intermediates:true});
  const task = FileSystem.createDownloadResumable(url,uri,{cache:false,sessionType:FileSystem.FileSystemSessionType.FOREGROUND});
  const abort = () => { void task.cancelAsync().catch(()=>undefined); };
  signal.addEventListener("abort",abort,{once:true});
  try {
    if(signal.aborted)throw new Error("File request canceled.");
    const result = await task.downloadAsync();
    if(signal.aborted || !result || result.status !== 200)throw new Error("Your saved file could not be downloaded. Try again.");
    if(target.mime === "application/pdf" && await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.Base64,position:0,length:5}) !== "JVBERi0=")throw new Error("The saved PDF could not be read.");
    if(signal.aborted)throw new Error("File request canceled.");
    return await retainDeviceFile(target,{uri,filename:target.filename,mime:target.mime,revision:target.revision,pageCount:target.pageCount,dispose});
  } catch(error) {await dispose();throw error;} finally {signal.removeEventListener("abort",abort);}
}
export async function eraseDeviceFiles(owner: string) {
  checkedFileTarget({owner,id:owner,revision:0});
  await FileSystem.deleteAsync(root()+owner,{idempotent:true});
}
