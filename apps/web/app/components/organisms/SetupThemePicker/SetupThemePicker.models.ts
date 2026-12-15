export interface SetupThemeOption {
  key: string;
  name: string;
  tagline: string;
  coreName: string;
  roomNames: string[];
  tokens: readonly string[];
}

export interface SetupThemePickerProps {
  themes: readonly SetupThemeOption[];
  selectedThemeKey: string;
  canEdit: boolean;
  onSelectTheme: (themeKey: string) => void;
}
