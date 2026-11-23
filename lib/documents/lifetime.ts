import { eraseAccountDeviceData } from "@/lib/account/deviceData";
import { erasePrivatePdfCache } from "@/lib/account/pdfCache";
import { eraseDeviceFiles } from "./fileCache";
import { allowPrivateCache, blockPrivateCache, drainPrivateWrites } from "./privateCache";
const cleanups=new Map<string,Promise<void>>();
export function clearPrivateAccount(owner:string) {
  const current=cleanups.get(owner);if(current)return current;
  blockPrivateCache(owner);
  const task=(async()=>{
    await drainPrivateWrites(owner);
    await eraseAccountDeviceData(owner);
    await eraseDeviceFiles(owner);
    await erasePrivatePdfCache();
  })();
  cleanups.set(owner,task);
  void task.then(()=>{if(cleanups.get(owner)===task)cleanups.delete(owner);},()=>undefined);
  return task;
}
export async function activatePrivateAccount(owner:string) {
  await cleanups.get(owner);
  allowPrivateCache(owner);
}
