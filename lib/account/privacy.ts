import { mobileEndpoint } from "@/lib/cv/api";

export type PrivacyFacts = {
  provider: string; model: string; disclosure_ready: boolean;
  recipients: string[]; data_use: string | null; retention: string | null; support_email: string | null;
  operator: string | null; country: string | null; app_retention: string | null; legal_approved: boolean;
};
export async function getPrivacyFacts(signal: AbortSignal): Promise<PrivacyFacts> {
  const response = await fetch(mobileEndpoint("/privacy"), { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Privacy details are unavailable. Please try again.");
  const data = await response.json() as PrivacyFacts;
  if (!data || typeof data.provider !== "string" || typeof data.model !== "string" || !Array.isArray(data.recipients) || !data.recipients.every(value => typeof value === "string") || typeof data.disclosure_ready !== "boolean") throw new Error("Privacy details are unavailable. Please try again.");
  return data;
}
