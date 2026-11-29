import { router, usePathname, useRootNavigationState, useGlobalSearchParams } from "expo-router";
import { AiConsentProvider } from "@/lib/aiConsent/AiConsentProvider";
import { AccountDeletionProvider } from "@/lib/account/AccountDeletionProvider";
import { TailoringProvider, useTailoring } from "@/lib/tailoring/TailoringProvider";
import "@/global.css";
import "@/appearance-polyfill";

import {
  Theme as NavigationTheme,
  ThemeProvider as NavigationThemeProvider,
  DefaultTheme as NavigationDefaultTheme,
  DarkTheme as NavigationDarkTheme,
} from "expo-router/react-navigation";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import * as React from "react";
import { Platform, View, type ViewInstance } from "react-native";
import { useColorScheme } from "@/lib/useColorScheme";
import { AuthProvider, useAuth } from "@/lib/auth/AuthProvider";
import { ThemeProvider, useTheme } from "@/theming/ThemeProvider";
import darkTheme from "@/theming/themes/dark";
import lightTheme from "@/theming/themes/light";
import {
  useFonts,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { PortalHost } from "@rn-primitives/portal";
import { WebPortalContext } from "@/components/WebPortalContext";
import { BrowserSafeArea } from "@/components/layout/BrowserSafeArea";
import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from "expo-router";

function RootContent() {
  const { session, loading: authLoading } = useAuth();
  const tailoring = useTailoring();
  const pathname = usePathname();
  const routeParams = useGlobalSearchParams<{ tailoringId?: string }>();
  const navigation = useRootNavigationState();
  const hasMounted = React.useRef(false);
  const [portalContainer, setPortalContainer] = React.useState<ViewInstance | null>(null);
  const { isDarkColorScheme } = useColorScheme();
  const { theme, setTheme } = useTheme();
  const [isColorSchemeLoaded, setIsColorSchemeLoaded] = React.useState(false);

  const [fontsLoaded, fontError] = useFonts({
    Inter_300Light,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const isLoadingFonts = !fontsLoaded && !fontError;

  const navigationTheme: NavigationTheme = React.useMemo(() => {
    const navigationThemeBase = isDarkColorScheme ? NavigationDarkTheme : NavigationDefaultTheme;
    const baseColors = navigationThemeBase.colors;
    return {
      ...navigationThemeBase,
      colors: {
        ...baseColors,
        background: theme.colors.background ?? baseColors.background,
        border: theme.colors.border ?? baseColors.border,
        card: theme.colors.card ?? baseColors.card,
        notification: theme.colors.destructive ?? baseColors.notification,
        primary: theme.colors.primaryEmphasis ?? baseColors.primary,
        text: theme.colors.foreground ?? baseColors.text,
      },
    };
  }, [theme, isDarkColorScheme]);

  React.useEffect(() => {
    if (isDarkColorScheme && theme.name !== "dark") {
      setTheme("dark");
    }
    if (!isDarkColorScheme && theme.name !== "light") {
      setTheme("light");
    }
  }, [isDarkColorScheme]);

  React.useEffect(() => {
    if (hasMounted.current) {
      return;
    }

    if (Platform.OS === "web" && typeof document !== "undefined") {
      // Adds the background color to the html element to prevent white background on overscroll.
      // eslint-disable-next-line no-undef
      document.documentElement.classList.add("bg-background");
    }
    setIsColorSchemeLoaded(true);
    hasMounted.current = true;
  }, []);

  React.useEffect(() => {
    if (!isLoadingFonts && !authLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoadingFonts, authLoading]);

  React.useEffect(() => {
    if (!session || !navigation?.key || isLoadingFonts || !isColorSchemeLoaded || pathname === "/account" || pathname === "/privacy" || pathname === "/auth" || pathname.startsWith("/auth/")) return;
    if (tailoring.pendingJobReview && tailoring.tailoringId && tailoring.status === "success") {
      // Processing keeps its existing success navigation. Recovery from Home
      // or a fresh launch opens the exact saved job's review here.
      if (pathname === "/tailoring/review" && routeParams.tailoringId === tailoring.tailoringId)
        tailoring.acknowledgeJobNavigation();
      else if (pathname !== "/tailoring/processing")
        router.replace({
          pathname: "/tailoring/review",
          params: { tailoringId: tailoring.tailoringId },
        });
    } else if (tailoring.pendingJobProcessing && tailoring.progressId) {
      if (pathname !== "/tailoring/processing") router.replace("/tailoring/processing");
      else tailoring.acknowledgeJobNavigation();
    }
  }, [
    session,
    navigation?.key,
    isLoadingFonts,
    isColorSchemeLoaded,
    pathname,
    routeParams.tailoringId,
    tailoring.pendingJobReview,
    tailoring.pendingJobProcessing,
    tailoring.tailoringId,
    tailoring.progressId,
    tailoring.status,
    tailoring.acknowledgeJobNavigation,
  ]);

  if (!isColorSchemeLoaded || isLoadingFonts || authLoading) {
    return null;
  }

  return (
    <WebPortalContext.Provider
      value={{ container: portalContainer as unknown as HTMLElement | null }}
    >
      <NavigationThemeProvider value={navigationTheme}>
        <StatusBar style={isDarkColorScheme ? "light" : "dark"} />
        <Stack
          screenOptions={() => ({
            headerStyle: {
              backgroundColor: theme.colors.background,
              borderBottomColor: theme.colors.border,
            },
            headerTintColor: theme.colors.foreground,
            headerTitleAlign: "center",
            headerTitleStyle: {
              fontFamily: theme.typography.h1?.fontFamily,
            },

            headerShown: false,
          })}
        >
          <Stack.Screen
            name="index"
            options={{
              title: "Home",
            }}
          />
          <Stack.Protected guard={!session}>
            <Stack.Screen name="auth/index" options={{ title: "Welcome", animation: "fade" }} />
            <Stack.Screen name="auth/email" options={{ title: "Continue with email" }} />
          </Stack.Protected>
          <Stack.Screen name="privacy" options={{ title: "Privacy" }} />
          <Stack.Screen name="legal/[document]" options={{ title: "Legal" }} />
          <Stack.Screen name="auth/[action]" options={{ title: "Account access" }} />
          <Stack.Screen name="auth/callback" options={{ title: "Signing in" }} />
          <Stack.Protected guard={!!session}>
            <Stack.Screen name="(tabs)" options={{ title: "Home" }} />
            <Stack.Screen name="my-cv" options={{ title: "My CVs" }} />
            <Stack.Screen name="delete-account" options={{ title: "Delete account", gestureEnabled: false }} />
            <Stack.Screen name="cv-editor/[id]" options={{ title: "Edit Resume" }} />
            <Stack.Screen name="cv-editor/[id]/job-match" options={{ title: "Job Match" }} />
            <Stack.Screen name="cv-editor/[id]/preview" options={{ title: "Preview PDF" }} />
            <Stack.Screen
              name="tailoring/processing"
              options={{ title: "Tailoring your resume", animation: "fade", gestureEnabled: false }}
            />
            <Stack.Screen
              name="tailoring/review"
              options={{ title: "Review your resume", animation: "fade" }}
            />
          </Stack.Protected>
        </Stack>
        {
          // View used as a portal container on web
          <View
            // eslint-disable-next-line react-native/no-inline-styles
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              pointerEvents: "none",
            }}
            ref={setPortalContainer}
          />
        }
        {
          // PortalHost used as a portal container on native
          <PortalHost />
        }
      </NavigationThemeProvider>
    </WebPortalContext.Provider>
  );
}

export default function RootLayout() {
  const { isDarkColorScheme } = useColorScheme();

  return (
    <ThemeProvider
      initialThemeName={isDarkColorScheme ? "dark" : "light"}
      themes={[lightTheme, darkTheme]}
    >
      <BrowserSafeArea>
        <AuthProvider>
          <AccountDeletionProvider>
            <AiConsentProvider>
              <TailoringProvider>
                <RootContent />
              </TailoringProvider>
            </AiConsentProvider>
          </AccountDeletionProvider>
        </AuthProvider>
      </BrowserSafeArea>
    </ThemeProvider>
  );
}
