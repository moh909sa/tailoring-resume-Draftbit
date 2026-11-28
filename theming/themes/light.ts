import { Theme } from "../Theme";

const lightTheme: Theme = {
  name: "light",
  colors: {
    background: "hsl(210 11.11% 96.47%)",
    foreground: "hsl(210 8% 9.8%)",
    card: "hsl(0 0% 100%)",
    cardForeground: "hsl(210 8% 9.8%)",
    popover: "hsl(0 0% 100%)",
    popoverForeground: "hsl(210 8% 9.8%)",
    primary: "hsl(215.38 93.81% 44.31%)",
    primaryForeground: "hsl(0 0% 100%)",
    primaryEmphasis: "hsl(216.52 92.93% 38.82%)",
    primaryPressed: "hsl(216.26 92.86% 38.43%)",
    primaryDisabled: "hsl(214 27% 40%)",
    secondary: "hsl(210 11.11% 92.94%)",
    secondaryForeground: "hsl(210 8% 9.8%)",
    tertiary: "hsl(213.11 92.89% 38.63%)",
    tertiaryForeground: "hsl(0 0% 100%)",
    muted: "hsl(210 11.11% 92.94%)",
    mutedForeground: "hsl(207.69 7.03% 36.27%)",
    accent: "hsl(210 13.04% 90.98%)",
    accentForeground: "hsl(210 8% 9.8%)",
    highlightMatched: "hsl(50 100% 70%)",
    highlightMatchedForeground: "hsl(240 10% 10%)",
    highlightAdded: "hsl(226 78% 45%)",
    highlightAddedForeground: "hsl(0 0% 100%)",
    scoreLow: "hsl(0 72% 43%)",
    scoreModerate: "hsl(21 90% 35%)",
    success: "hsl(142 71% 25%)",
    successForeground: "hsl(0 0% 98%)",
    warning: "hsl(45 100% 51%)",
    warningForeground: "hsl(43.9 100% 8.04%)",
    destructive: "hsl(356.76 69.81% 41.57%)",
    destructiveForeground: "hsl(0 0% 100%)",
    destructiveEmphasis: "hsl(356.17 72.31% 38.24%)",
    border: "hsl(210 8.33% 85.88%)",
    notification: "hsl(210 8.33% 85.88%)",
    input: "hsl(207.69 5.31% 48.04%)",
    ring: "hsl(216.52 92.93% 38.82%)",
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

export default lightTheme;
