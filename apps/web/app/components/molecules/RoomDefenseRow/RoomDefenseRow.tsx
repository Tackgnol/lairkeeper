import { useTranslation } from 'react-i18next';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { Token } from '../../atoms/Token/Token';
import type { RoomDefenseRowProps } from './RoomDefenseRow.models';
import './RoomDefenseRow.styles.css';

/** Single dungeon defense entry showing token, localized kind/tier, description, and duty owner. */
export function RoomDefenseRow({
  kind,
  tier,
  description,
  tokenFile,
  ownerName,
  ownerPortrait,
}: RoomDefenseRowProps) {
  const { t } = useTranslation();
  const kindLabel = t(`dungeon.kinds.${kind}`);

  return (
    <div className="wo-defense-row">
      <div className="wo-defense-row__info">
        <Token file={tokenFile} alt={kindLabel} size="md" />
        <div>
          <strong>{t('dungeon.defenseSummary', { kind: kindLabel, tier })}</strong>
          <div className="wo-subtitle">{description}</div>
          {ownerName ? (
            <div className="wo-subtitle">{t('dungeon.rollsThis', { name: ownerName })}</div>
          ) : null}
        </div>
      </div>
      {ownerName && ownerPortrait ? (
        <Portrait file={ownerPortrait} alt={ownerName} size="xs" />
      ) : null}
    </div>
  );
}
