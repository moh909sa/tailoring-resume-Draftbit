interface Typography {
  fontSize?: string;
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: string;
  lineHeight?: string;
  letterSpacing?: string;
}

export interface Theme {
  name: string;
  colors: {
    background?: string;
    foreground?: string;
    card?: string;
    cardForeground?: string;
    popover?: string;
    popoverForeground?: string;
    primary?: string;
    primaryForeground?: string;
    primaryEmphasis?: string;
    primaryPressed?: string;
    primaryDisabled?: string;
    secondary?: string;
    secondaryForeground?: string;
    tertiary?: string;
    tertiaryForeground?: string;
    muted?: string;
    mutedForeground?: string;
    accent?: string;
    accentForeground?: string;
    destructive?: string;
    destructiveForeground?: string;
    destructiveEmphasis?: string;
    highlightMatched?: string;
    highlightMatchedForeground?: string;
    highlightAdded?: string;
    highlightAddedForeground?: string;
    scoreLow?: string;
    scoreModerate?: string;
    success?: string;
    successForeground?: string;
    warning?: string;
    warningForeground?: string;
    border?: string;
    input?: string;
    ring?: string;
    overlay?: string;
    notification?: string;
    authBackground?: string;
    authForeground?: string;
    authMuted?: string;
    authLink?: string;
    authSurface?: string;
    authBorder?: string;
    authProviderBorder?: string;
    authApple?: string;
    authAppleForeground?: string;
  };
  typography: {
    h1?: Typography;
    h2?: Typography;
    h3?: Typography;
    h4?: Typography;
    h5?: Typography;
    h6?: Typography;
    body?: Typography;
    caption?: Typography;
    button?: Typography;
    editorTitle?: Typography;
    tabLabel?: Typography;
    authHeading?: Typography;
    authBrand?: Typography;
    authBody?: Typography;
    authAction?: Typography;
    authLegal?: Typography;
  };
}
