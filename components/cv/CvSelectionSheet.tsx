import { ActivityIndicator, FlatList, Pressable, View } from "react-native";
import { AppSheet } from "@/components/layout/AppSheet";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { CvRow } from "@/components/cv/CvRow";
import { DocumentEmptyState } from "@/components/cv/DocumentEmptyState";
import { Notice } from "@/components/cv/Notice";
import LucideIcon from "@/lib/icons/LucideIcon";
import { useTheme } from "@/theming/ThemeProvider";
import type { Resume } from "@/lib/cv/types";

export function CvSelectionSheet({
  visible,
  resumes,
  selectedId,
  loading,
  error,
  onClose,
  onSelect,
  onUpload,
  onRefresh,
}: {
  visible: boolean;
  resumes: Resume[];
  selectedId: string | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onUpload: () => void;
  onRefresh: () => void;
}) {
  const { theme } = useTheme();
  return (
    <AppSheet visible={visible} onClose={onClose}>
      <ScreenHeader
        title="Choose a CV"
        action={
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close CV selection"
            className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-card active:bg-secondary"
          >
            <LucideIcon name="X" size={20} className="text-foreground" />
          </Pressable>
        }
      />
      <FlatList
        data={resumes}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-5 pb-8 pt-4"
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onSelect(item.id)}
            disabled={item.processing_status !== "ready" || item.recovery_required}
            accessibilityRole="button"
            accessibilityLabel={"Choose " + item.original_filename}
            accessibilityState={{ selected: selectedId === item.id, disabled: item.processing_status !== "ready" || item.recovery_required }}
            className="active:opacity-90"
          >
            <CvRow resume={item} selected={selectedId === item.id} />
          </Pressable>
        )}
        ListHeaderComponent={
          <View className="mb-4 gap-3">
            <Text className="text-body leading-6 text-muted-foreground">Choose a CV marked Ready. If processing failed, retry it in My CVs.</Text>
          {error ? (
            <View className="mb-5 gap-3">
              <Notice tone="error" message={error} />
              <Button variant="outline" onPress={onRefresh}>
                <Text>Try again</Text>
              </Button>
            </View>
          ) : null}
          </View>
        }
        ListFooterComponent={resumes.length ? <Button variant="outline" onPress={onUpload} className="mt-3 rounded-xl"><Text>Manage or upload CVs</Text></Button> : undefined}
        ListEmptyComponent={
          loading ? (
            <View className="items-center gap-3 py-12">
              <ActivityIndicator color={theme.colors.primaryEmphasis} />
              <Text className="text-body text-muted-foreground">Loading your CVs…</Text>
            </View>
          ) : !error ? (
            <DocumentEmptyState
              title="Start with your original CV"
              description="Upload a CV to your library, then come back here to choose it."
              action={
                <Button onPress={onUpload} className="h-12 rounded-xl">
                  <Text>Go to My CVs</Text>
                </Button>
              }
            />
          ) : undefined
        }
      />
    </AppSheet>
  );
}
