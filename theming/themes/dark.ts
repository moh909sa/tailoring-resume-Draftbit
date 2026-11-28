import { Theme } from "../Theme";

const darkTheme: Theme = {
  name: "dark",
  colors: {
    background: "hsl(180 2.33% 8.43%)",
    foreground: "hsl(210 12.5% 96.86%)",
    card: "hsl(180 3.03% 12.94%)",
    cardForeground: "hsl(210 12.5% 96.86%)",
    popover: "hsl(200 3.53% 16.67%)",
    popoverForeground: "hsl(210 12.5% 96.86%)",
    primary: "hsl(216.2 93.68% 49.61%)",
    primaryForeground: "hsl(0 0% 100%)",
    primaryEmphasis: "hsl(215.65 100% 72.94%)",
    primaryPressed: "hsl(217.18 92.21% 45.29%)",
    primaryDisabled: "hsl(211 33% 28%)",
    secondary: "hsl(200 3.53% 16.67%)",
    secondaryForeground: "hsl(210 12.5% 96.86%)",
    tertiary: "hsl(214.43 100% 76.08%)",
    tertiaryForeground: "hsl(220 60% 12%)",
    muted: "hsl(200 3.53% 16.67%)",
    mutedForeground: "hsl(212.73 6.75% 68.04%)",
    accent: "hsl(200 3.03% 19.41%)",
    accentForeground: "hsl(210 12.5% 96.86%)",
    highlightMatched: "hsl(50 100% 70%)",
    highlightMatchedForeground: "hsl(240 10% 10%)",
    highlightAdded: "hsl(226 78% 45%)",
    highlightAddedForeground: "hsl(0 0% 100%)",
    scoreLow: "hsl(0 85% 72%)",
    scoreModerate: "hsl(27 96% 61%)",
    success: "hsl(142 70.6% 45.3%)",
    successForeground: "hsl(147 38.46% 10.2%)",
    warning: "hsl(45 100% 51%)",
    warningForeground: "hsl(43.9 100% 8.04%)",
    destructive: "hsl(356.94 66.24% 46.47%)",
    destructiveForeground: "hsl(0 0% 100%)",
    destructiveEmphasis: "hsl(358.41 100% 77.84%)",
    border: "hsl(195 3.7% 21.18%)",
    notification: "hsl(195 3.7% 21.18%)",
    input: "hsl(201.82 4.42% 48.82%)",
    ring: "hsl(215.65 100% 72.94%)",
    overlay: "hsl(0 0% 0%)",
  },
  typography: {
    editorTitle: {fontSize:"17px",fontFamily:"Inter_600SemiBold"},
    h1: {
      fontSize: "36px",
      fontFamily: "Inter_700Bold",
    },
    h2: {
      fontSize: "24px",
      fontFamily: "Inter_700Bold",
    },
    h3: {
      fontSize: "20px",
      fontFamily: "Inter_600SemiBold",
    },
    h4: {
      fontSize: "18px",
      fontFamily: "Inter_600SemiBold",
    },
    h5: {
      fontSize: "16px",
      fontFamily: "Inter_500Medium",
    },
    h6: {
      fontSize: "14px",
      fontFamily: "Inter_500Medium",
    },
    body: {
      fontSize: "15px",
      fontFamily: "Inter_400Regular",
    },
    caption: {
      fontSize: "12px",
      fontFamily: "Inter_400Regular",
    },
    button: {
      fontSize: "16px",
      fontFamily: "Inter_500Medium",
    },
  },
};

export default darkTheme;
