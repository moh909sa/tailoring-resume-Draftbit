import { checkedFileTarget, fileCacheKind, type FileTarget, type PrivateFile } from "./fileTypes";
import { privateEpoch, privateWrite, privateWriteAllowed } from "./privateCache";

type Stored = {owner: string; target: FileTarget; blob: Blob};
function database(): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request = globalThis.indexedDB.open("cv-private-files-v1",1);
    request.onupgradeneeded = ()=>{request.result.createObjectStore("files");};
    request.onsuccess = ()=>resolve(request.result);
    request.onerror = ()=>reject(new Error("Browser storage is unavailable."));
  });
}
async function transaction<T>(mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T> {
  const db = await database();
  try {
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction("files",mode),request=action(tx.objectStore("files"));
      tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
  } finally {db.close();}
}
const key=(owner:string,kind:FileTarget["kind"],id:string,revision:number)=>owner+":"+fileCacheKind(kind,id,revision);
function fromBlob(target:FileTarget,blob:Blob,deviceCopy=false):PrivateFile {
  const uri=URL.createObjectURL(blob);
  return {uri,filename:target.filename,mime:target.mime,revision:target.revision,pageCount:target.pageCount,deviceCopy,dispose:async()=>URL.revokeObjectURL(uri)};
}
export async function readDeviceFile(owner:string,kind:FileTarget["kind"],id:string,revision:number):Promise<PrivateFile|null> {
  checkedFileTarget({owner,id,revision});const epoch=privateEpoch(owner);
  const stored=await transaction<Stored|undefined>("readonly",store=>store.get(key(owner,kind,id,revision))).catch(()=>undefined);
  if(!stored || stored.owner!==owner || stored.target.id!==id || stored.target.revision!==revision || !privateWriteAllowed(owner,epoch))return null;
  if(stored.target.size!==undefined && stored.blob.size!==stored.target.size)return null;
  return fromBlob(stored.target,stored.blob,true);
}
export async function retainDeviceBlob(target:FileTarget,blob:Blob):Promise<PrivateFile> {
  checkedFileTarget(target);const epoch=privateEpoch(target.owner);
  if(target.size!==undefined && blob.size!==target.size)throw new Error("The saved file could not be verified.");
  const stored:Stored={owner:target.owner,target:{...target,size:blob.size},blob};
  await privateWrite(target.owner,epoch,()=>transaction("readwrite",store=>store.put(stored,key(target.owner,target.kind,target.id,target.revision)))).catch(()=>undefined);
  if(!privateWriteAllowed(target.owner,epoch))throw new Error("Your account changed. Reopen your saved file.");
  return fromBlob(target,blob);
}
export async function downloadPrivateFile(target:FileTarget,url:string,signal:AbortSignal):Promise<PrivateFile> {
  const response=await fetch(url,{signal,cache:"no-store"});
  if(!response.ok)throw new Error("Your saved file could not be downloaded. Try again.");
  const blob=await response.blob();
  if(target.mime==="application/pdf" && await blob.slice(0,5).text()!=="%PDF-")throw new Error("The saved PDF could not be read.");
  if(signal.aborted)throw new Error("File request canceled.");
  return retainDeviceBlob(target,blob);
}
export async function eraseDeviceFiles(owner:string) {
  await transaction("readwrite",store=>{
    const request=store.openCursor();
    request.onsuccess=()=>{const cursor=request.result;if(cursor){if(String(cursor.key).startsWith(owner+":"))cursor.delete();cursor.continue();}};
    return request;
  });
}
