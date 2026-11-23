import { readOriginalLibrary } from "@/lib/documents/reads";
import { privateEpoch, readPrivateCopy, savePrivateCopy } from "@/lib/documents/privateCache";
import { parseResumeList } from "@/lib/cv/types";
import { saveOriginal } from "@/lib/documents/original";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { useAuth } from "@/lib/auth/AuthProvider";
import { createCvFormData } from "@/lib/cv/file";
import { deleteResume, uploadResume, retryResumeProcessing } from "@/lib/cv/api";
import { CV_MIME_TYPES, type CvNotice, type Resume, type UploadProgress } from "@/lib/cv/types";

type ListState = {
  ownerId: string | null;
  resumes: Resume[];
  loaded: boolean;
  deviceCopy?: boolean;
  error: string | null;
};

export function useMyCv() {
  const { session } = useAuth();
  const ownerId = session?.user?.id ?? null;
  const owner = useRef(ownerId);
  owner.current = ownerId;
  const [list, setList] = useState<ListState>({ ownerId, resumes: [], loaded: false, error: null });
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<CvNotice | null>(null);
  const [picking, setPicking] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const retryRequest = useRef<AbortController | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteRequest = useRef<AbortController | null>(null);
  const originalRequest = useRef<AbortController | null>(null);
  const [openingOriginalId,setOpeningOriginalId] = useState<string | null>(null);
  const listRequest = useRef<AbortController | null>(null);
  const uploadRequest = useRef<AbortController | null>(null);
  const busy = useRef(false);

  const refresh = useCallback(async (): Promise<Resume[] | null> => {
    if (!ownerId) return null;
    listRequest.current?.abort();
    const controller = new AbortController();
    listRequest.current = controller;
    setRefreshing(true);
    try {
      const result = await readOriginalLibrary(ownerId, controller.signal);
      const resumes = result.items;
      if (!controller.signal.aborted && owner.current === ownerId) {
        setList({ ownerId, resumes, loaded: true, error: null, deviceCopy: result.deviceCopy });
        return resumes;
      }
    } catch (error) {
      if (!controller.signal.aborted && owner.current === ownerId) {
        setList((previous) => ({
          ownerId,
          resumes: previous.ownerId === ownerId ? previous.resumes : [],
          loaded: true,
          error:
            error instanceof Error
              ? error.message
              : "Your CVs could not be loaded. Please try again.",
        }));
      }
    } finally {
      if (listRequest.current === controller && owner.current === ownerId) setRefreshing(false);
    }
    return null;
  }, [ownerId]);

  useEffect(() => {
    owner.current = ownerId;
    setList({ ownerId, resumes: [], loaded: false, error: null });
    let active=true;
    if(ownerId)void readPrivateCopy<unknown>(ownerId,"originals").then(copy=>{
      if(!active || !copy)return;
      try {const resumes=parseResumeList(copy.value);setList(previous=>previous.ownerId===ownerId && !previous.loaded ? {ownerId,resumes,loaded:true,error:null,deviceCopy:true}:previous);}catch { /* Refresh will replace a damaged copy. */ }
    });
    setOpeningOriginalId(null);
    setNotice(null);
    setUploadProgress(null);
    setPicking(false);
    setDeletingId(null);
    setRetryingId(null);
    setDeleteError(null);
    deleteRequest.current = null;
    setRefreshing(false);
    busy.current = false;
    const foreground = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => {
      active=false;
      originalRequest.current?.abort();
      owner.current = null;
      listRequest.current?.abort();
      uploadRequest.current?.abort();
      deleteRequest.current?.abort();
      retryRequest.current?.abort();
      retryRequest.current = null;
      foreground.remove();
    };
  }, [ownerId, refresh]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const visibleList =
    list.ownerId === ownerId ? list : { ownerId, resumes: [], loaded: false, error: null };
  const hasProcessing = visibleList.resumes.some(
    (cv) => cv.processing_status === "pending" || cv.processing_status === "processing",
  );

  useEffect(() => {
    if (!ownerId || !hasProcessing) return;
    const timer = setInterval(() => void refresh(), 8000);
    return () => clearInterval(timer);
  }, [ownerId, hasProcessing, refresh]);

  const upload = useCallback(async () => {
    if (!ownerId || busy.current) return;
    busy.current = true;
    setNotice(null);
    setPicking(true);
    let attemptedUpload = false;
    const controller = new AbortController();
    uploadRequest.current = controller;
    try {
      // Open directly from the tap, which browsers require for their file picker.
      const result = await DocumentPicker.getDocumentAsync({
        type: Object.values(CV_MIME_TYPES),
        multiple: false,
        copyToCacheDirectory: true,
        base64: false,
      });
      if (controller.signal.aborted || owner.current !== ownerId || result.canceled) return;
      const asset = result.assets[0];
      if (!asset) throw new Error("No file was selected. Please choose your CV again.");
      const form = createCvFormData(asset);
      setPicking(false);
      setUploadProgress({ phase: "uploading", percent: null });
      attemptedUpload = true;
      const saved = await uploadResume(ownerId, form, controller.signal, (progress) => {
        if (owner.current === ownerId && !controller.signal.aborted) setUploadProgress(progress);
      });
      if (controller.signal.aborted || owner.current !== ownerId) return;
      // Keep the confirmed original even when the subsequent list request fails.
      setList((previous) => ({
        ownerId,
        loaded: true,
        error: null,
        resumes: [
          saved,
          ...(previous.ownerId === ownerId ? previous.resumes : []).filter(
            (cv) => cv.id !== saved.id,
          ),
        ],
      }));
      setNotice(
        saved.processing_status === "failed" || saved.recovery_required
          ? {
              tone: "info",
              message: "CV uploaded. Processing could not finish, but your original is saved.",
            }
          : {
              tone: "success",
              message:
                saved.processing_status === "ready"
                  ? "CV uploaded successfully."
                  : "CV uploaded. Processing is in progress.",
            },
      );
      setUploadProgress(null);
      busy.current = false;
      await refresh();
    } catch (error) {
      if (controller.signal.aborted || owner.current !== ownerId) return;
      // A failed processing response can still leave a safely stored original.
      if (attemptedUpload) await refresh();
      if (controller.signal.aborted || owner.current !== ownerId) return;
      const message = error instanceof Error ? error.message : "Your CV could not be uploaded.";
      setNotice({
        tone: "error",
        message: attemptedUpload
          ? message +
            " Check your CVs below before uploading again; the original may have been saved."
          : message,
      });
    } finally {
      if (uploadRequest.current === controller && owner.current === ownerId) {
        setPicking(false);
        setUploadProgress(null);
        busy.current = false;
      }
    }
  }, [ownerId, refresh]);

  const remove = useCallback(
    async (resumeId: string): Promise<boolean> => {
      if (!ownerId || deleteRequest.current) return false;
      const controller = new AbortController();
      deleteRequest.current = controller;
      setDeletingId(resumeId);
      setDeleteError(null);
      try {
        await deleteResume(ownerId, resumeId, controller.signal);
        if (controller.signal.aborted || owner.current !== ownerId) return false;
        const epoch=privateEpoch(ownerId);
        const copy=await readPrivateCopy<Resume[]>(ownerId,"originals");
        if(copy)await savePrivateCopy(ownerId,"originals",copy.value.filter(item=>item.id!==resumeId),epoch).catch(()=>undefined);
        // Retain the confirmed deletion even if refreshing the list fails.
        listRequest.current?.abort();
        setList((previous) =>
          previous.ownerId === ownerId
            ? {
                ...previous,
                resumes: previous.resumes.filter((resume) => resume.id !== resumeId),
              }
            : previous,
        );
        setNotice({ tone: "success", message: "CV deleted successfully." });
        await refresh();
        return true;
      } catch (error) {
        if (!controller.signal.aborted && owner.current === ownerId) {
          setDeleteError(
            error instanceof Error
              ? error.message
              : "Your CV could not be deleted. Please try again.",
          );
        }
        return false;
      } finally {
        if (deleteRequest.current === controller && owner.current === ownerId) {
          deleteRequest.current = null;
          setDeletingId(null);
        }
      }
    },
    [ownerId, refresh],
  );

  const retryProcessing = useCallback(async (resumeId: string) => {
    if (!ownerId || retryRequest.current || busy.current || deleteRequest.current) return;
    const controller = new AbortController();
    retryRequest.current = controller;
    setRetryingId(resumeId);
    setNotice(null);
    try {
      const saved = await retryResumeProcessing(ownerId, resumeId, controller.signal);
      if (controller.signal.aborted || owner.current !== ownerId) return;
      setList(previous => previous.ownerId === ownerId ? { ...previous, resumes: previous.resumes.map(item => item.id === saved.id ? saved : item) } : previous);
      setNotice({ tone: saved.processing_status === "failed" || saved.recovery_required ? "info" : "success", message: saved.processing_status === "ready" && !saved.recovery_required ? "Your CV is ready to tailor." : saved.processing_status === "failed" || saved.recovery_required ? "Processing could not finish. Your original is still saved; please try again later." : "Processing has restarted. Your original stays unchanged." });
    } catch (error) {
      if (!controller.signal.aborted && owner.current === ownerId) setNotice({ tone: "error", message: (error instanceof Error ? error.message : "Processing could not be restarted.") + " Check the updated status before retrying." });
    } finally {
      if (retryRequest.current === controller && owner.current === ownerId) {
        retryRequest.current = null;
        setRetryingId(null);
        await refresh();
      }
    }
  }, [ownerId, refresh]);

  const openOriginal=useCallback(async (resumeId:string)=>{
    if(!ownerId || originalRequest.current)return;
    const controller=new AbortController();originalRequest.current=controller;
    setOpeningOriginalId(resumeId);setNotice(null);
    try {
      await saveOriginal(ownerId,resumeId,controller.signal);
      if(!controller.signal.aborted && owner.current===ownerId)setNotice({tone:"success",message:"Original opened. Use the share sheet or download to save a separate copy."});
    } catch(error) {
      if(!controller.signal.aborted && owner.current===ownerId)setNotice({tone:"error",message:error instanceof Error?error.message:"Your original could not be opened. Reconnect and try again."});
    } finally {if(originalRequest.current===controller){originalRequest.current=null;if(owner.current===ownerId)setOpeningOriginalId(null);}}
  },[ownerId]);

  return {
    resumes: visibleList.resumes,
    listError: visibleList.error,
    deviceCopy: !!visibleList.deviceCopy,
    openOriginal,
    openingOriginalId,
    loading: !!ownerId && !visibleList.loaded,
    refreshing,
    picking,
    uploadProgress,
    notice,
    dismissNotice: () => setNotice(null),
    refresh,
    upload,
    remove,
    retryProcessing,
    retryingId,
    deletingId,
    deleteError,
    clearDeleteError: () => setDeleteError(null),
  };
}
