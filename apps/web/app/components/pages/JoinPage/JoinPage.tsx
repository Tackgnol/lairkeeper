import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import { useJoinCampaign } from './JoinPage.hooks';
import type { JoinPageProps } from './JoinPage.models';
import './JoinPage.styles.css';

/** Campaign join page calling POST /api/join and redirecting to character builder (WO-031). */
export function JoinPage({ campaign, code }: JoinPageProps) {
  const { t } = useTranslation();
  const join = useJoinCampaign(campaign);

  return (
    <div className="wo-sheet">
      <main className="wo-join">
        {campaign ? (
          <section className="wo-join__card">
            <h1>{campaign.name}</h1>
            <p className="wo-subtitle">
              {t('join.campaignMeta', {
                theme: t(`campaigns.themes.${campaign.themeKey}`, {
                  defaultValue: campaign.themeKey,
                }),
                tier: campaign.dungeonTier,
                code: campaign.joinCode,
              })}
            </p>
            <Field id="join-display-name" label={t('join.tableNameLabel')}>
              <WriteInLine
                id="join-display-name"
                value={join.displayName}
                onChange={(e) => join.setDisplayName(e.target.value)}
                placeholder={t('join.tableNamePlaceholder')}
              />
            </Field>
            {join.errorKey ? (
              <p role="alert" className="wo-join__error">
                {t(join.errorKey)}
              </p>
            ) : null}
            <InkButton
              variant="primary"
              isDisabled={join.joining}
              onPress={() => void join.submit()}
              fullWidth
            >
              {join.joining ? t('join.joining') : t('join.submit')}
            </InkButton>
          </section>
        ) : (
          <section className="wo-join__card">
            <h1>{t('join.notFoundTitle')}</h1>
            <p className="wo-subtitle">{t('join.notFoundDesc', { code })}</p>
            <Link to="/">{t('join.returnHome')}</Link>
          </section>
        )}
      </main>
    </div>
  );
}
