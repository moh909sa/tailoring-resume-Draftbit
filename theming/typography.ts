import type { Theme } from "./Theme";

export const appTypography = {
  h1: { fontSize: "36px", lineHeight: "42px", fontFamily: "Inter_700Bold", letterSpacing: "-1.1px" },
  h2: { fontSize: "25px", lineHeight: "31px", fontFamily: "Inter_600SemiBold", letterSpacing: "-0.55px" },
  h3: { fontSize: "21px", lineHeight: "27px", fontFamily: "Inter_600SemiBold" },
  h4: { fontSize: "18px", lineHeight: "24px", fontFamily: "Inter_600SemiBold" },
  h5: { fontSize: "16px", lineHeight: "22px", fontFamily: "Inter_600SemiBold" },
  h6: { fontSize: "14px", lineHeight: "20px", fontFamily: "Inter_500Medium" },
  body: { fontSize: "16px", lineHeight: "24px", fontFamily: "Inter_400Regular" },
  caption: { fontSize: "13px", lineHeight: "18px", fontFamily: "Inter_400Regular" },
  button: { fontSize: "15px", lineHeight: "20px", fontFamily: "Inter_600SemiBold" },
  editorTitle: { fontSize: "17px", lineHeight: "22px", fontFamily: "Inter_600SemiBold" },
  tabLabel: { fontSize: "12px", lineHeight: "16px", fontFamily: "Inter_500Medium" },
  authHeading: { fontSize: "38px", lineHeight: "44px", fontFamily: "Inter_700Bold", letterSpacing: "-1.1px" },
  authBrand: { fontSize: "16px", lineHeight: "22px", fontFamily: "Inter_600SemiBold", letterSpacing: "-0.25px" },
  authBody: { fontSize: "18px", lineHeight: "25px", fontFamily: "Inter_400Regular", letterSpacing: "0px" },
  authAction: { fontSize: "14.5px", lineHeight: "20px", fontFamily: "Inter_600SemiBold", letterSpacing: "-0.2px" },
  authLegal: { fontSize: "11.5px", lineHeight: "18px", fontFamily: "Inter_600SemiBold" },
} satisfies Theme["typography"];
