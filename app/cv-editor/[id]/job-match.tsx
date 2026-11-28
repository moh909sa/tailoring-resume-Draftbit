import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppScreen } from "@/components/layout/AppScreen";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/cv/Notice";
import { AccountSheet } from "@/components/cv/AccountSheet";
import { JobMatch } from "@/components/editor/JobMatch";
import LucideIcon from "@/lib/icons/LucideIcon";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useKeywordHistory } from "@/lib/editor/useKeywordHistory";
import { useCvEditor } from "@/lib/editor/useCvEditor";
import { emptyWorkspace } from "@/lib/editor/session";
import { resumeSections } from "@/components/editor/sections";
import { cn } from "@/lib/utils";

export default function JobMatchScreen() {
  const { id, editorReturnTo } = useLocalSearchParams<{ id?: string | string[]; editorReturnTo?: string }>();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const editor = useCvEditor(id);
  const document = editor.document;
  const workspace = editor.workspace ?? emptyWorkspace();
  const keywordHistory = useKeywordHistory(session?.user.id, document?.tailoring_id);
  const sections = editor.resume ? resumeSections(editor.resume) : [];
  const [showSignIn, setShowSignIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const attempted = useRef(new Set<string>());
  const request = useRef<symbol | null>(null);
  const revisionKey = JSON.stringify([session?.user.id, document?.tailoring_id, document?.revision]);
  const needsAnalysis = !editor.analysis?.score || editor.analysis.status !== "current" || editor.analysis.revision !== document?.revision;
  // Wait for autosaves rather than asking scoring to flush in-progress editor text.
  const ready = !!session?.user.id && !!document && !editor.loading && !editor.error && !editor.refreshError && editor.saveState === "saved";
  const refreshMatch = useCallback(async () => {
    if (request.current || editor.analysisLoading) return;
    if (editor.refreshError) {
      await editor.reload();
      return;
    }
    const token = Symbol();
    request.current = token;
    attempted.current.add(revisionKey);
    setRefreshing(true);
    setRefreshError(false);
    try { await editor.refreshAnalysis(); }
    catch { setRefreshError(true); }
    finally { if (request.current === token) { request.current = null; setRefreshing(false); } }
  }, [editor.analysisLoading, editor.refreshError, editor.refreshAnalysis, editor.reload, revisionKey]);
  const autoPending = ready && needsAnalysis && !attempted.current.has(revisionKey);
  useEffect(() => {
    if (!ready || request.current) return;
    if (editor.analysisLoading) { attempted.current.add(revisionKey); return; }
    if (needsAnalysis && !attempted.current.has(revisionKey)) void refreshMatch();
  }, [ready, needsAnalysis, revisionKey, editor.analysisLoading, refreshMatch, refreshing]);
  const back = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else if (document) router.replace({ pathname: "/cv-editor/[id]", params: { id: document.tailoring_id, ...(editorReturnTo === "library" || editorReturnTo === "tailor" ? { returnTo: editorReturnTo } : {}) } });
    else router.replace("/(tabs)/library/tailored-cvs");
  };
  const openSection = (key: string) => {
    const found = sections.find(s => key === "skills" ? /^(additional|technicalSkills|professionalSkills|skills)$/.test(s.key) : key === "workExperience" ? /workExperience|experience$/.test(s.key) : s.key === key);
    if (!found) return;
    editor.updateWorkspace({ tool: "content", trayOpen: true, panelHeight: workspace.panelHeight || 190, sectionKey: found.key, fieldPath: null, fieldLabel: null });
    back();
  };
  const recoveryMessage = [editor.refreshError, editor.problem].filter(Boolean).join(" ");
  return <AppScreen>
    <View className="min-h-14 shrink-0 flex-row items-center gap-1 border-b border-border bg-background px-2 py-1">
      <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 native:h-[44px] native:w-[44px]" accessibilityLabel="Back to Edit Resume" onPress={back}><LucideIcon name="ChevronLeft" size={22} className="text-foreground" /></Button>
      <Text accessibilityRole="header" className="text-editor-title min-w-0 flex-1 text-foreground">Job Match</Text>
    </View>
    {editor.loading ? <View className="flex-1 items-center justify-center gap-4 bg-background"><ActivityIndicator /><Text className="text-body text-muted-foreground">Opening your saved CV…</Text></View>
      : !document || !editor.resume || editor.error ? <View className="flex-1 justify-center gap-4 bg-background px-6">
        <Notice tone="error" message={editor.error ?? "This CV could not be opened."} />
        {!editor.routeError ? <Button onPress={() => session && editor.accessStatus !== 401 ? void editor.reload() : setShowSignIn(true)}><Text>{session && editor.accessStatus !== 401 ? "Try again" : "Sign in"}</Text></Button> : null}
        <Button variant="outline" onPress={back}><Text>Back to Edit Resume</Text></Button>
      </View>
      : <View className="flex-1 bg-background">
        {recoveryMessage ? <View className="gap-2 bg-background px-4 py-3">
          <Notice tone="error" message={recoveryMessage} />
          {editor.refreshError || editor.saveState !== "conflict" ? <Button variant="outline" size="sm" className="min-h-11 native:min-h-[44px]" onPress={() => void (editor.refreshError ? editor.reload() : editor.flush())}><Text>{editor.refreshError ? "Retry refresh" : "Retry saving"}</Text></Button> : null}
        </View> : null}
        {editor.saveState === "conflict" ? <View className="gap-2 border-b border-border bg-background px-4 py-3"><View className="flex-row gap-2"><Button className="min-h-11 native:min-h-[44px] flex-1" onPress={() => void editor.resolveConflict("local")}><Text>Keep my edits</Text></Button><Button variant="outline" className="min-h-11 native:min-h-[44px] flex-1" onPress={() => void editor.resolveConflict("server")}><Text>Use saved version</Text></Button></View></View> : null}
        <View accessibilityRole="tablist" className="flex-row border-b border-border bg-background px-3">
          {([["overview", "Overview"], ["highlights", "Keyword Highlights"]] as const).map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: workspace.matchSection === key }} onPress={() => editor.updateWorkspace({ matchSection: key })} className={cn("min-h-11 native:min-h-[44px] min-w-0 flex-1 items-center justify-center border-b-2 bg-background px-2 py-2", workspace.matchSection === key ? "border-primary" : "border-transparent")}><Text className={cn("text-caption text-center", workspace.matchSection === key ? "text-primary" : "text-muted-foreground")}>{label}</Text></Pressable>)}
        </View>
        <ScrollView className="flex-1 bg-background" contentContainerClassName="px-4 pt-3" contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) }} keyboardShouldPersistTaps="handled">
          <JobMatch error={refreshError ? "Couldn’t update your match. Try again." : editor.analysisError} savedResume={document.resume} history={keywordHistory.history} historyLoading={keywordHistory.historyLoading} historyError={keywordHistory.historyError} onRetryHistory={keywordHistory.retryHistory} template={editor.layoutDraft?.template ?? editor.layout?.template ?? document.layout?.template} section={workspace.matchSection} analysis={editor.analysis} revision={document.revision} dirty={editor.saveState !== "saved" || !!editor.refreshError} loading={autoPending || refreshing || editor.analysisLoading} jobDescription={document.job.description} onRefresh={() => void refreshMatch()} onEdit={openSection} />
        </ScrollView>
      </View>}
    <AccountSheet visible={showSignIn} onClose={() => { setShowSignIn(false); void editor.reload(); }} />
  </AppScreen>;
}
