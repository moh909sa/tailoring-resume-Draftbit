import type { ReactNode } from "react";
import { View } from "react-native";

// SDK 58 no longer measures browser insets through safe-area-context.
// Apply them once around the navigator, and separately around modal portals.
export function BrowserSafeArea({ children }: { children: ReactNode }) {
  return (
    <View className="h-full w-full pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]">
      {children}
    </View>
  );
}
