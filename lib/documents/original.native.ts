import * as Sharing from "expo-sharing";
import { originalArtifact } from "./artifacts";
import { readDeviceFile, downloadPrivateFile } from "./fileCache.native";
export async function saveOriginal(owner:string,id:string,signal:AbortSignal) {
  const cached=await readDeviceFile(owner,"original",id,0);
  const stored=cached ? null : await originalArtifact(owner,id,signal);
  const file=cached ?? (stored ? await downloadPrivateFile(stored.target,stored.url,signal) : null);
  if(!file || signal.aborted)throw new Error("Original file request canceled.");
  if(!(await Sharing.isAvailableAsync()))throw new Error("Your original is kept on this device. Sharing is unavailable here.");
  await Sharing.shareAsync(file.uri,{mimeType:file.mime,dialogTitle:"Save or share your original CV"});
}
