import { clearPrivateAccount } from "@/lib/documents/lifetime";
import { blockPrivateCache } from "@/lib/documents/privateCache";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { AppScreen } from "@/components/layout/AppScreen";
import { Notice } from "@/components/cv/Notice";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth/AuthProvider";
import { submitDeletion, type Deletion } from "./api";
import { retireAccount } from "./deviceData";

const key = "account-deletion-v1";
const Context = createContext<{ start: () => Promise<void> } | null>(null);
export function useAccountDeletion() {
  const value = useContext(Context);
  if (!value) throw new Error("Account deletion requires its provider.");
  return value;
}

export function AccountDeletionProvider({ children }: { children: ReactNode }) {
  const owner = useAuth().session?.user.id;
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<Deletion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const running = useRef(false);
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (!active || !raw) return;
      const value = JSON.parse(raw) as Deletion;
      if (typeof value.owner !== "string" || !/^[a-f0-9]{64}$/.test(value.receipt) || typeof value.begun !== "boolean") throw new Error("Invalid deletion record");
      retireAccount(value.owner);
      blockPrivateCache(value.owner);
      setPending(value);
    }).catch(() => { if (active) setError("Couldn’t read the deletion request. Reopen the app to try again."); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  const resume = useCallback(async (record: Deletion) => {
    if (running.current) return;
    running.current = true;
    setBusy(true); setError(null);
    try {
      if (!record.begun) {
        await submitDeletion(record, false);
        record = { ...record, begun: true };
        await AsyncStorage.setItem(key, JSON.stringify(record));
        setPending(record);
      }
      await submitDeletion(record, true);
      // Removing the session unmounts account-owned readers; retired guards fence late storage writes.
      const signedOut = await supabase?.auth.signOut({ scope: "local" });
      if (signedOut?.error) throw signedOut.error;
      await clearPrivateAccount(record.owner);
      await AsyncStorage.removeItem(key);
      setPending(null); setComplete(true);
    } catch {
      setError("Deletion hasn’t finished. Reconnect and resume it here. Your request is saved on this device.");
    } finally { running.current = false; setBusy(false); }
  }, []);

  async function start() {
    if (!owner || pending || running.current) return;
    const record = { owner, receipt: (Crypto.randomUUID() + Crypto.randomUUID()).replaceAll("-", ""), begun: false };
    await AsyncStorage.setItem(key, JSON.stringify(record));
    retireAccount(owner);
    blockPrivateCache(owner);
    setPending(record);
  }

  // A confirmed deletion replaces the whole workspace so no editor can continue saving.
  useEffect(() => { if (ready && pending && !pending.begun) void resume(pending); }, [ready, pending, resume]);

  if (!ready || pending || complete || error) return (
    <AppScreen><View className="flex-1 justify-center gap-5 px-6 py-10">
      <Text accessibilityRole="header" className="text-h2 text-foreground">{complete ? "Account deleted" : pending ? "Deleting your account" : "Checking account"}</Text>
      <Text className="text-body leading-6 text-muted-foreground">{complete ? "Your account and CVs have been removed from the live service. Files you saved outside the app stay on your device." : pending ? "Your account is locked while we remove your CVs and account data." : "Restoring your account settings…"}</Text>
      {error ? <Notice tone="error" message={error} /> : null}
      {busy || !ready ? <ActivityIndicator /> : null}
      {pending && !busy ? <Button onPress={() => void resume(pending)}><Text>Resume deletion</Text></Button> : null}
      {complete ? <Button onPress={() => { setComplete(false); setError(null); }}><Text>Done</Text></Button> : null}
    </View></AppScreen>
  );
  return <Context.Provider value={{ start }}>{children}</Context.Provider>;
}
