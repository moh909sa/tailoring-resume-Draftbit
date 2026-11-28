import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppScreen } from "@/components/layout/AppScreen";
import { Notice } from "@/components/cv/Notice";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import LucideIcon from "@/lib/icons/LucideIcon";
import { getPrivacyFacts, type PrivacyFacts } from "@/lib/account/privacy";

export default function LegalScreen() {
  const { document } = useLocalSearchParams<{ document: string }>();
  const title = document === "privacy" ? "Privacy Policy" : document === "support" ? "Support" : "Terms";
  const [facts, setFacts] = useState<PrivacyFacts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    void getPrivacyFacts(controller.signal).then(value => { if (!controller.signal.aborted) setFacts(value); }).catch(() => { if (!controller.signal.aborted) setError("Couldn’t load the current privacy details."); });
    return () => controller.abort();
  }, [attempt]);
  const email = facts?.support_email ?? process.env.EXPO_PUBLIC_SUPPORT_EMAIL;
  const validEmail = !!email && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email);
  const section = (heading: string, body: string) => <View className="gap-2" key={heading}><Text accessibilityRole="header" className="text-h4 text-foreground">{heading}</Text><Text className="text-body leading-6 text-muted-foreground">{body}</Text></View>;
  function back() { if (router.canGoBack()) router.back(); else router.replace("/(tabs)/account"); }
  return <AppScreen>
    <View className="min-h-16 flex-row items-center gap-2 px-4 py-3">
      <Button accessibilityLabel="Go back" variant="ghost" size="icon" onPress={back}><LucideIcon name="ChevronLeft" size={22} className="text-foreground" /></Button>
      <Text accessibilityRole="header" className="text-h2 min-w-0 flex-1 text-foreground">{title}</Text>
    </View>
    <ScrollView contentContainerClassName="gap-6 px-5 pb-10 pt-4">
      {document !== "support" && !facts?.legal_approved ? <Notice tone="info" message="Draft — business details and policy approval are pending." /> : null}
      {!facts && !error ? <ActivityIndicator /> : null}
      {error ? <><Notice tone="error" message={error} /><Button variant="outline" onPress={() => setAttempt(value => value + 1)}><Text>Try again</Text></Button></> : null}
      {facts ? <>
        {document === "privacy" ? <>
          {section("Your information", "We process your sign-in email, uploaded CVs, contact details in those CVs, job descriptions, saved edits and AI permission choices to provide the app.")}
          {section("Where it goes", "Supabase handles authentication, private original-file storage and account records. Railway runs the CV service and stores working CVs, revisions and jobs. PDF and DOCX text is extracted on Railway.")}
          {section("AI processing", facts.disclosure_ready ? `${facts.recipients.join(" and ")} ${facts.data_use ?? "process the CV details described in your permission notice."} Active model: ${facts.model}. ${facts.retention ?? ""}` : "New AI processing is blocked while the receiving providers and data-sharing disclosure are verified.")}
          {section("Your choice", "Allow or decline in My Account → Privacy → Manage AI permissions. Turning AI off stops new AI requests; saved CVs stay accessible. Requests already sent cannot be recalled.")}
          {section("Retention and deletion", facts.app_retention ?? "The app’s retention schedule and backup deletion rules are awaiting confirmation. No fixed deletion period or zero-retention promise has been approved.")}
          {section("Delete your account", "My Account → Delete account removes the live account, original files, CVs, edits, revisions and jobs. A content-free account identifier and private deletion receipt remain to prevent retries or late jobs restoring deleted data. Backup copies and data already received by AI providers follow their applicable retention rules. Files you export remain under your control.")}
          {section("On your device", "The app stores your sign-in session and account-specific recovery drafts on this device. PDF previews use temporary files. Account deletion clears this app’s recovery drafts and PDF preview cache on the device completing the request; copies on other devices or saved to Files cannot be remotely erased.")}
        </> : document === "terms" ? <>
          {section("Using the app", "Use documents and job details you have permission to provide. Keep your sign-in credentials private. Do not use the service unlawfully or attempt to access another person’s account.")}
          {section("Your CV", "You keep ownership of your documents. Processing is used to provide the features you request. AI processing requires your separate permission.")}
          {section("Check your results", "AI suggestions can be inaccurate. Review every CV before sharing it and confirm that skills and experience are true. The app does not guarantee interviews, job offers or an employer’s scoring result.")}
          {section("Payments", "In-app subscriptions are not connected yet. Prices, allowances, renewal terms and access after expiry must be agreed before paid subscriptions launch.")}
          {section("Closing your account", "You can request permanent deletion in My Account. Deleting an account does not cancel a subscription billed by Apple; manage it in iPhone Settings → your name → Subscriptions.")}
        </> : section("How can we help?", "Tell us what you were doing and what happened. Please don’t email passwords, verification links or your full CV.")}
        {facts.operator ? section("Operator", `${facts.operator}${facts.country ? ` · ${facts.country}` : ""}`) : document !== "support" ? section("Operator", "Legal operator name and country awaiting confirmation.") : null}
      </> : null}
      {validEmail ? <Button variant="outline" onPress={() => void Linking.openURL(`mailto:${email}`).catch(() => setError("Couldn’t open Mail. Please use the email address below."))}><Text>Email support</Text></Button> : <Text className="text-body text-muted-foreground">Public support contact awaiting confirmation.</Text>}
      {validEmail ? <Text selectable className="text-body text-foreground">{email}</Text> : null}
    </ScrollView>
  </AppScreen>;
}
