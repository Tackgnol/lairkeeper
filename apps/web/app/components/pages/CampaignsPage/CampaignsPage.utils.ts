import type { InkSelectOption } from '../../atoms/InkSelect/InkSelect.models';
import { DUNGEON_THEME_KEYS } from './CampaignsPage.schemas';

/** Build translated dungeon theme options for the create-campaign select. */
export function buildThemeOptions(translateTheme: (themeKey: string) => string): InkSelectOption[] {
  return DUNGEON_THEME_KEYS.map((key) => ({
    value: key,
    label: translateTheme(key),
  }));
}
