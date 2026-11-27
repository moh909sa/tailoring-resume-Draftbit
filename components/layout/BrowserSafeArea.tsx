import type { ReactNode } from "react";

// Native insets remain owned by Expo Router and each screen's SafeAreaView.
export function BrowserSafeArea({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
