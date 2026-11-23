import AsyncStorage from "@react-native-async-storage/async-storage";
import { editorStorageKey } from "@/lib/editor/session";
import { parseEditorDocument } from "@/lib/editor/types";
import { privateEpoch, privateWriteAllowed, readPrivateCopy } from "./privateCache";
export async function readDeviceEditorDocument(owner:string,id:string) {
  const epoch=privateEpoch(owner);
  const raw=await AsyncStorage.getItem(editorStorageKey(owner,id));
  if(!privateWriteAllowed(owner,epoch))return null;
  try {
    const cloudCopy=await readPrivateCopy<unknown>(owner,"document:"+id);
    if(!raw && cloudCopy){const document=parseEditorDocument(cloudCopy.value);return document.tailoring_id===id ? document : null;}
    if(!raw)return null;
    const copy=JSON.parse(raw);
    if(copy.version!==1)return null;
    const document=parseEditorDocument(copy.document);
    return document.tailoring_id===id ? document : null;
  } catch{return null;}
}

export async function readDeviceEditorBackup(owner:string,id:string) {
  const epoch=privateEpoch(owner);
  const raw=await AsyncStorage.getItem(editorStorageKey(owner,id));
  if(!privateWriteAllowed(owner,epoch))return null;
  if(raw)return raw;
  const document=await readDeviceEditorDocument(owner,id);
  return document ? JSON.stringify({version:1,document,resume:document.resume,layout:document.layout,confirmedSkills:document.confirmed_skills,pending:null,dirty:false}) : null;
}
