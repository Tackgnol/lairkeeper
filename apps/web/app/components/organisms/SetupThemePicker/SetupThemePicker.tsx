import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { Token } from '../../atoms/Token/Token';
import { RuledList } from '../../molecules/RuledList/RuledList';
import type { SetupThemePickerProps } from './SetupThemePicker.models';
import './SetupThemePicker.styles.css';

/** Selectable dungeon theme list with room tokens and buildable room preview. */
export function SetupThemePicker({
  themes,
  selectedThemeKey,
  canEdit,
  onSelectTheme,
}: SetupThemePickerProps) {
  const { t } = useTranslation();
  const activeTheme = themes.find((th) => th.key === selectedThemeKey) ?? themes[0];

  return (
    <section aria-label={t('setup.theme')}>
      <h2>{t('setup.theme')}</h2>
      <RuledList>
        {themes.map((theme) => {
          const selected = theme.key === selectedThemeKey;
          return (
            <Button
              key={theme.key}
              type="button"
              isDisabled={!canEdit}
              aria-pressed={selected}
              onPress={() => onSelectTheme(theme.key)}
              className={clsx(
                'wo-setup-themes__row',
                selected && 'wo-setup-themes__row--selected'
              )}
            >
              <div>
                <div className="wo-setup-themes__name">{theme.name}</div>
                <div className="wo-subtitle">
                  {theme.coreName} · {theme.tagline}
                </div>
              </div>
              <div className="wo-setup-themes__tokens">
                {theme.tokens.map((file) => (
                  <Token key={file} file={file} alt="" size="md" />
                ))}
              </div>
            </Button>
          );
        })}
      </RuledList>
      {activeTheme ? (
        <p className="wo-subtitle">
          {t('setup.themeRoomsPreview', {
            theme: activeTheme.name,
            rooms: activeTheme.roomNames.join(', '),
          })}
        </p>
      ) : null}
    </section>
  );
}
