import { originalArtifact } from "./artifacts";
import { readDeviceFile, downloadPrivateFile } from "./fileCache.web";
export async function saveOriginal(owner:string,id:string,signal:AbortSignal) {
  const cached=await readDeviceFile(owner,"original",id,0);
  const stored=cached ? null : await originalArtifact(owner,id,signal);
  const file=cached ?? (stored ? await downloadPrivateFile(stored.target,stored.url,signal) : null);
  if(!file || signal.aborted)throw new Error("Original file request canceled.");
  try {
    const link=globalThis.document.createElement("a");link.href=file.uri;link.download=file.filename;link.style.display="none";globalThis.document.body.appendChild(link);link.click();link.remove();
  } finally {setTimeout(()=>{void file.dispose();},1000);}
}
