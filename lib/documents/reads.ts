import { supabase } from "@/lib/supabase";
import { parseResumeList, type Resume } from "@/lib/cv/types";
import { parseEditorDocument, parseTailoredCvs, type TailoredCvSummary } from "@/lib/editor/types";
import { privateEpoch, readPrivateCopy, savePrivateCopy, updatePrivateCopy } from "./privateCache";

export type LibraryRead<T> = {items: T[]; deviceCopy: boolean; checkedAt: string};
export class DocumentReadError extends Error {
  constructor(message: string, public readonly status: number) { super(message); this.name = "DocumentReadError"; }
}
export function readError(error: {code?: string; message?: string}): Error {
  if (["PGRST301", "PGRST302", "PGRST303"].includes(error.code ?? "")) return new DocumentReadError("Please sign in again to open your saved work.", 401);
  if (error.code === "42501") return new DocumentReadError("Your saved work could not be accessed with this account.", 403);
  return new Error("Your saved work could not be refreshed. Check your connection and try again.");
}
export async function documentClient(owner: string) {
  if (!supabase) throw new DocumentReadError("Please sign in to open your saved work.", 401);
  const {data, error} = await supabase.auth.getSession();
  if (error) throw readError(error);
  if (data.session?.user.id !== owner) throw new DocumentReadError("Your account changed. Sign in to open your saved work.", 401);
  return supabase;
}
export async function cloudRead<T>(owner: string, signal: AbortSignal, read: (client: NonNullable<typeof supabase>, signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  let rejectWait:(error:Error)=>void=()=>{};
  const canceled=new Promise<never>((_resolve,reject)=>{rejectWait=reject;});
  const abort = () => {controller.abort();rejectWait(new Error(signal.aborted ? "Request canceled." : "Your saved work could not be refreshed. Check your connection and try again."));};
  signal.addEventListener("abort", abort, {once:true});
  const timer=setTimeout(abort,7000);
  try {
    return await Promise.race([canceled,(async()=>{
      if(signal.aborted)throw new Error("Request canceled.");
      const client=await documentClient(owner);
      if(controller.signal.aborted)throw new Error("Your saved work could not be refreshed.");
      const value=await read(client,controller.signal);
      if(controller.signal.aborted)throw new Error("Your saved work could not be refreshed.");
      await documentClient(owner);
      if(controller.signal.aborted)throw new Error("Your saved work could not be refreshed.");
      return value;
    })()]);
  } finally {clearTimeout(timer);signal.removeEventListener("abort",abort);}
}

async function library<T>(owner: string, kind: string, signal: AbortSignal, load: () => Promise<T[]>, parse: (value: unknown) => T[]): Promise<LibraryRead<T>> {
  const epoch = privateEpoch(owner);
  try {
    const items = await load();
    if (signal.aborted) throw new Error("Request canceled.");
    await savePrivateCopy(owner, kind, items, epoch).catch(() => undefined);
    return {items, deviceCopy: false, checkedAt: new Date().toISOString()};
  } catch (error) {
    if (signal.aborted || error instanceof DocumentReadError) throw error;
    const copy = await readPrivateCopy<unknown>(owner, kind);
    if (!copy) throw error;
    return {items: parse(copy.value), deviceCopy: true, checkedAt: copy.checkedAt};
  }
}
export function readOriginalLibrary(owner: string, signal: AbortSignal): Promise<LibraryRead<Resume>> {
  return library(owner, "originals", signal, () => cloudRead(owner, signal, async (client, abort) => {
    const {data, error} = await client.from("cv_originals").select("*").eq("user_id", owner).order("created_at", {ascending: false}).abortSignal(abort);
    if (error) throw readError(error);
    return parseResumeList(data);
  }), parseResumeList);
}
export async function readTailoredLibrary(owner:string,signal:AbortSignal,offset=0,limit=30):Promise<LibraryRead<TailoredCvSummary>> {
  const epoch=privateEpoch(owner);
  try {
    const items=await cloudRead(owner,signal,async(client,abort)=>{
      const {data,error}=await client.from("cv_saved_library").select("*").eq("user_id",owner).order("created_at",{ascending:false}).order("id").range(offset,offset+limit-1).abortSignal(abort);
      if(error)throw readError(error);
      return parseTailoredCvs(data);
    });
    await savePrivateCopy(owner,"tailored:"+offset+":"+limit,items,epoch).catch(()=>undefined);
    await updatePrivateCopy<TailoredCvSummary[]>(owner,"saved-library",previous=>mergeLibrary(previous,items),epoch).catch(()=>undefined);
    return {items,deviceCopy:false,checkedAt:new Date().toISOString()};
  } catch(error) {
    if(signal.aborted || error instanceof DocumentReadError)throw error;
    const all=await readPrivateCopy<unknown>(owner,"saved-library");
    if(all)return {items:parseTailoredCvs(all.value).slice(offset,offset+limit),deviceCopy:true,checkedAt:all.checkedAt};
    const page=await readPrivateCopy<unknown>(owner,"tailored:"+offset+":"+limit);
    if(page)return {items:parseTailoredCvs(page.value),deviceCopy:true,checkedAt:page.checkedAt};
    throw error;
  }
}
function mergeLibrary(previous:TailoredCvSummary[]|null,items:TailoredCvSummary[]) {
  return [...new Map([...(previous??[]),...items].map(item=>[item.id,item])).values()]
    .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at) || a.id.localeCompare(b.id));
}

export async function readSavedDocument(owner: string, id: string, signal: AbortSignal) {
  // Recovery is owned by CvEditorSession. Never return a cached document here
  // as though it were a fresh cloud revision for conflict resolution or saving.
  const epoch=privateEpoch(owner);
  const document=await cloudRead(owner, signal, async (client, abort) => {
    const {data, error} = await client.from("cv_saved_documents").select("*").eq("user_id", owner).eq("tailoring_id", id).abortSignal(abort).maybeSingle();
    if (error) throw readError(error);
    if (!data) throw new DocumentReadError("This saved CV is no longer available to this account.", 404);
    const doc = parseEditorDocument(data);
    if (doc.tailoring_id !== id) throw new Error("The saved CV could not be verified.");
    return doc;
  });
  await savePrivateCopy(owner,"document:"+id,document,epoch).catch(()=>undefined);
  await updatePrivateCopy<TailoredCvSummary[]>(owner,"saved-library",previous=>mergeLibrary(previous,[
    {id,job_title:document.job.title,company:document.job.company,status:"ready",created_at:previous?.find(item=>item.id===id)?.created_at ?? document.updated_at,updated_at:document.updated_at},
  ]),epoch).catch(()=>undefined);
  return document;
}
export const deviceLibraryMessage = "Showing this device’s saved list. Reconnect to check for newer changes.";
