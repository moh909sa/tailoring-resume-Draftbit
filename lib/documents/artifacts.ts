import { cloudRead, readError } from "./reads";
import type { FileTarget } from "./fileTypes";

export async function pdfArtifact(owner:string,id:string,revision:number,signal:AbortSignal):Promise<{target:FileTarget;url:string}|null> {
  return cloudRead(owner,signal,async(client,abort)=>{
  const {data,error}=await client.from("cv_pdf_artifacts").select("*").eq("user_id",owner).eq("tailoring_id",id).eq("revision",revision).abortSignal(abort).maybeSingle();
  if(error)throw readError(error);
  if(!data)return null;
  if(data.user_id!==owner || data.tailoring_id!==id || data.revision!==revision || data.storage_bucket!=="cv-pdf-artifacts" || data.storage_path!==`${owner}/${id}/${revision}.pdf` || !/^[a-f0-9]{64}$/.test(data.sha256))throw new Error("This PDF’s saved version could not be verified.");
  const signed=await client.storage.from("cv-pdf-artifacts").createSignedUrl(data.storage_path,120);
  if(signed.error)throw new Error("Your stored PDF could not be opened. Reconnect and try again.");
  if(signal.aborted)throw new Error("PDF request canceled.");
  return {target:{owner,id,kind:"pdf",revision,filename:`Tailored-CV-v${revision}.pdf`,mime:"application/pdf",size:data.file_size_bytes,pageCount:data.page_count ?? undefined},url:signed.data.signedUrl};
  });
}
export async function originalArtifact(owner:string,id:string,signal:AbortSignal) {
  return cloudRead(owner,signal,async(client,abort)=>{
  const {data,error}=await client.from("cv_originals").select("storage_bucket,storage_path,mime_type,original_filename,file_size_bytes").eq("user_id",owner).eq("id",id).abortSignal(abort).maybeSingle();
  if(error)throw readError(error);
  const extension=data?.mime_type==="application/pdf"?".pdf":".docx";
  if(!data || data.storage_bucket!=="resume-files" || data.storage_path!==`${owner}/${id}/original${extension}`)throw new Error("This original file is no longer available to this account.");
  const signed=await client.storage.from("resume-files").createSignedUrl(data.storage_path,120);
  if(signed.error)throw new Error("Your original file could not be opened. Reconnect and try again.");
  return {target:{owner,id,kind:"original",revision:0,filename:data.original_filename,mime:data.mime_type,size:data.file_size_bytes} satisfies FileTarget,url:signed.data.signedUrl};
  });
}
