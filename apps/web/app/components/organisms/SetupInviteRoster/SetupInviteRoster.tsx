import { ROLE } from '@wo/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { SetupInviteRosterProps } from './SetupInviteRoster.models';
import './SetupInviteRoster.styles.css';

const COPY_FEEDBACK_MS = 2000;

/** Invite code card with clipboard copy/rotation and live party roster on the setup screen. */
export function SetupInviteRoster({
  joinCode,
  roster,
  canRotateCode,
  onRotateCode,
}: SetupInviteRosterProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = () => {
    if (typeof window === 'undefined') {
      return;
    }
    const url = `${window.location.origin}/join/${encodeURIComponent(joinCode)}`;
    void navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
  };

  return (
    <>
      <section className="wo-setup-invite__box">
        <h2>{t('setup.inviteTitle')}</h2>
        <div className="wo-setup-invite__code">{joinCode}</div>
        <InkButton variant="secondary" onPress={handleCopyInvite} fullWidth>
          <Icon name="clipboard" size="md" />
          <span>{copied ? t('actions.copied') : t('actions.copyLink')}</span>
        </InkButton>
        {canRotateCode ? (
          <InkButton variant="dashed" onPress={onRotateCode} fullWidth>
            <Icon name="arrow-path" size="md" />
            <span>{t('actions.rotateCode')}</span>
          </InkButton>
        ) : null}
      </section>

      <section>
        <h2>{t('setup.partyRoster')}</h2>
        <RuledList>
          {roster.map((item) => {
            const isGmRow = item.role === ROLE.Gm;
            const isReady = isGmRow || item.character !== null;
            return (
              <RuledRow key={item.memberId}>
                <div className="wo-setup-invite__member">
                  <Portrait
                    file={item.character?.portraitFile ?? 'pc-vex.png'}
                    alt={item.character?.name ?? item.displayName}
                    size="sm"
                  />
                  <div>
                    <strong>{item.character?.name ?? item.displayName}</strong>
                    <div className="wo-subtitle">
                      {isGmRow
                        ? t('roles.gm')
                        : item.character
                          ? `${item.character.race} ${item.character.callingKey}`
                          : t('setup.choosingCalling')}
                    </div>
                  </div>
                </div>
                <span
                  className={
                    isReady ? 'wo-setup-invite__status--ready' : 'wo-setup-invite__status--building'
                  }
                >
                  {isGmRow
                    ? t('roles.gm')
                    : item.character
                      ? t('setup.ready')
                      : t('setup.building')}
                </span>
              </RuledRow>
            );
          })}
        </RuledList>
      </section>
    </>
  );
}
