import { mobileAccessToken, mobileEndpoint } from "@/lib/cv/api";
import { pdfPath, pdfPageCount, validatePdfResponse, type EditorPdf } from "./pdfTypes";
import { readDeviceFile, downloadPrivateFile, retainDeviceBlob } from "@/lib/documents/fileCache.web";
import { pdfArtifact } from "@/lib/documents/artifacts";

export async function loadEditorPdf(ownerId: string, id: string, revision: number, signal: AbortSignal): Promise<EditorPdf> {
  const cached = await readDeviceFile(ownerId,"pdf",id,revision);
  if(signal.aborted)throw new Error("PDF preview canceled.");
  if(cached)return cached;
  const stored=await pdfArtifact(ownerId,id,revision,signal);
  if(stored)return downloadPrivateFile(stored.target,stored.url,signal);
  try { return await renderEditorPdf(ownerId,id,revision,signal); }
  catch(error) { if(signal.aborted)throw error;throw new Error("Your saved CV is available. Creating this PDF needs the processing service. Try again when it is available."); }
}
async function renderEditorPdf(ownerId: string, id: string, revision: number, signal: AbortSignal): Promise<EditorPdf> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await mobileAccessToken(ownerId, attempt === 1);
    const response = await fetch(mobileEndpoint(pdfPath(id, revision)), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/pdf" },
      signal,
      cache: "no-store",
    });
    if (response.status === 401 && attempt === 0) continue;
    validatePdfResponse(response.status, response.headers.get("content-type"), response.headers.get("x-resume-revision"), revision);
    const blob = await response.blob();
    if ((await blob.slice(0, 5).text()) !== "%PDF-") throw new Error("The service returned an unreadable PDF. Please try again.");
    if (signal.aborted) throw new Error("PDF preview canceled.");
    return retainDeviceBlob({owner:ownerId,id,kind:"pdf",revision,filename:`Tailored-CV-v${revision}.pdf`,mime:"application/pdf",pageCount:pdfPageCount(response.headers.get("x-pdf-page-count"))},blob);
  }
  throw new Error("Please sign in again to preview this CV.");
}

export async function shareEditorPdf(pdf: EditorPdf): Promise<void> {
  const anchor = globalThis.document.createElement("a");
  anchor.href = pdf.uri;
  anchor.download = pdf.filename;
  globalThis.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
