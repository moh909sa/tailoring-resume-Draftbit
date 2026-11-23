import { CvApiError, mobileAccessToken, mobileEndpoint } from "@/lib/cv/api";

export type Deletion = { owner: string; receipt: string; begun: boolean };
export async function submitDeletion(deletion: Deletion, finish: boolean): Promise<void> {
  const token = finish ? null : await mobileAccessToken(deletion.owner);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch(mobileEndpoint(finish ? "/account/deletion/complete" : "/account/deletion"), {
      method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ receipt: deletion.receipt }),
    });
    if (!response.ok) throw new CvApiError("Deletion could not finish. Reconnect and tap Resume deletion.", response.status);
    const result: unknown = await response.json();
    if (!result || typeof result !== "object" || !("status" in result) || result.status !== (finish ? "complete" : "deleting")) {
      throw new Error("Deletion has not been confirmed. Tap Resume deletion.");
    }
  } finally { clearTimeout(timer); }
}
