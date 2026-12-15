import { zodResolver } from '@hookform/resolvers/zod';
import { ROLE } from '@wo/contracts';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Form, Link, useSubmit } from 'react-router';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkSelect } from '../../atoms/InkSelect/InkSelect';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { CampaignsPageProps, CreateCampaignValues } from './CampaignsPage.models';
import { createCampaignSchema } from './CampaignsPage.schemas';
import { buildThemeOptions } from './CampaignsPage.utils';
import './CampaignsPage.styles.css';

/** Signed-in user's campaign directory and new campaign creation form (WO-031). */
export function CampaignsPage({ campaigns, signedIn, actionError }: CampaignsPageProps) {
  const { t } = useTranslation();
  const submit = useSubmit();
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateCampaignValues>({
    resolver: zodResolver(createCampaignSchema),
    defaultValues: { name: '', themeKey: 'stronghold' },
  });

  const nameReg = register('name');
  const themeOptions = buildThemeOptions((key) => t(`campaigns.themes.${key}`));
  const rawError = errors.name?.message ?? actionError;
  const nameError = rawError ? t(rawError, { defaultValue: rawError }) : undefined;

  const onValid = (_values: CreateCampaignValues, event?: React.BaseSyntheticEvent) => {
    if (event?.target instanceof HTMLFormElement) {
      submit(event.target, { method: 'post' });
    }
  };

  return (
    <div className="wo-sheet">
      <main className="wo-campaigns">
        <header>
          <h1>{t('home.campaigns')}</h1>
          <p className="wo-subtitle">
            {signedIn ? t('campaigns.subtitleSignedIn') : t('campaigns.subtitleSignedOut')}
          </p>
        </header>

        {signedIn ? (
          <Form
            method="post"
            className="wo-campaigns__form"
            onSubmit={handleSubmit(onValid)}
            noValidate
          >
            <CsrfInput />
            <Field id="camp-name" label={t('setup.lairName')} error={nameError}>
              <WriteInLine
                id="camp-name"
                placeholder={t('campaigns.lairNamePlaceholder')}
                name={nameReg.name}
                onChange={nameReg.onChange}
                onBlur={nameReg.onBlur}
                inputRef={nameReg.ref}
              />
            </Field>
            <Field id="camp-theme" label={t('setup.theme')}>
              <Controller
                control={control}
                name="themeKey"
                render={({ field }) => (
                  <InkSelect
                    id="camp-theme"
                    name={field.name}
                    options={themeOptions}
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </Field>
            <InkButton type="submit" variant="primary">
              {t('home.createCampaign')}
            </InkButton>
          </Form>
        ) : (
          <div className="wo-campaigns__form">
            <a
              href="/api/auth/oauth2/login/logto?returnTo=/campaigns"
              className="wo-btn wo-btn--primary"
            >
              {t('campaigns.signInLogto')}
            </a>
            <a
              href="/api/dev/persona?userId=demo-gm-user&redirect=/campaigns"
              className="wo-btn wo-btn--secondary"
            >
              {t('campaigns.useDemoGm')}
            </a>
          </div>
        )}

        <RuledList>
          {campaigns.length === 0 ? (
            <RuledRow>
              <span>{t('campaigns.empty')}</span>
            </RuledRow>
          ) : (
            campaigns.map((camp) => (
              <RuledRow key={camp.campaignId}>
                <div>
                  <strong>{camp.name}</strong>
                  <div className="wo-subtitle">
                    {t('campaigns.meta', {
                      theme: t(`campaigns.themes.${camp.themeKey}`, {
                        defaultValue: camp.themeKey,
                      }),
                      tier: camp.dungeonTier,
                      cycle: camp.cycleNumber,
                      code: camp.joinCode,
                      role: t(`roles.${camp.role}`),
                    })}
                  </div>
                </div>
                <Link
                  to={
                    camp.role === ROLE.Gm
                      ? `/c/${camp.campaignId}/cycle`
                      : `/c/${camp.campaignId}/me`
                  }
                  className="wo-btn wo-btn--secondary"
                >
                  {t('campaigns.open')}
                </Link>
              </RuledRow>
            ))
          )}
        </RuledList>

        <Link to="/">← {t('appName')}</Link>
      </main>
    </div>
  );
}
