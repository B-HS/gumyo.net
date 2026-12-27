import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { PageFrame } from '@features/app-shell/page-frame'
import { PrivacyTable } from '@features/iidx-rank/privacy-policy/privacy-table'
import { LegalDocument } from '@features/legal-document/legal-document'
import { LegalList } from '@features/legal-document/legal-list'
import { LegalSection } from '@features/legal-document/legal-section'
import {
    ANONYMOUS_PREFERENCES_COOKIE_NAME,
    ANONYMOUS_PREFERENCES_STORAGE_KEY,
    CHECKER_TOUCH_HINT_STORAGE_KEY,
    CONTACT_EMAIL,
    DASHBOARD_COMMENTS_SEEN_STORAGE_KEY_PREFIX,
    EXTENSION_ISSUES_URL,
    IIDX_RANK_THEME,
    IIDX_SESSION_COOKIE_NAME,
    LOCALE_COOKIE_NAME,
    PRIVACY_EFFECTIVE_DATE,
    SIDEBAR_COOKIE_NAME,
    SITE_ISSUES_URL,
} from '@shared/iidx-rank/constants/site'
import { ExternalAnchor } from '@shared/ui/external-anchor'

const EFFECTIVE_DATE = new Date(PRIVACY_EFFECTIVE_DATE)
const SESSION_COOKIE_NAME = `__Host-${IIDX_SESSION_COOKIE_NAME}`
const OAUTH_STATE_COOKIE_NAME = '__Host-iidx.sso'
const PER_ACCOUNT_KEY_SUFFIX = '*'

const SCOPE_ITEMS = ['site', 'extension'] as const
const COLLECTED_ROWS = [
    'signUp',
    'socialSignIn',
    'session',
    'profile',
    'relations',
    'records',
    'eamusementImport',
    'board',
    'upload',
    'preferences',
    'visit',
] as const
const PURPOSE_ITEMS = ['account', 'records', 'community', 'abuse', 'statistics'] as const
const VISIBILITY_ITEMS = ['board', 'publicProfile', 'listing', 'privateProfile', 'neverShown', 'files'] as const
const EXTENSION_READ_ITEMS = ['login', 'status', 'charts'] as const
const EXTENSION_STORE_ITEMS = ['dataset', 'login', 'rank', 'location'] as const
const EXTENSION_SEND_ITEMS = ['session', 'handoff', 'payload', 'exportFile'] as const
const EXTENSION_NEVER_ITEMS = ['credentials', 'otherSites', 'otherServers', 'otherPlayers'] as const
const BROWSER_STORAGE_ROWS = [
    { name: SESSION_COOKIE_NAME, kind: 'cookie', purpose: 'session' },
    { name: OAUTH_STATE_COOKIE_NAME, kind: 'cookie', purpose: 'oauthState' },
    { name: LOCALE_COOKIE_NAME, kind: 'cookie', purpose: 'locale' },
    { name: SIDEBAR_COOKIE_NAME, kind: 'cookie', purpose: 'sidebar' },
    { name: ANONYMOUS_PREFERENCES_COOKIE_NAME, kind: 'cookie', purpose: 'anonymousDisplay' },
    { name: ANONYMOUS_PREFERENCES_STORAGE_KEY, kind: 'localStorage', purpose: 'anonymousDisplay' },
    { name: IIDX_RANK_THEME.storageKey, kind: 'localStorage', purpose: 'theme' },
    { name: CHECKER_TOUCH_HINT_STORAGE_KEY, kind: 'localStorage', purpose: 'touchHint' },
    { name: DASHBOARD_COMMENTS_SEEN_STORAGE_KEY_PREFIX + PER_ACCOUNT_KEY_SUFFIX, kind: 'localStorage', purpose: 'commentsSeen' },
] as const
const PROVIDER_ROWS = [
    { key: 'aws', name: 'Amazon Web Services' },
    { key: 'hub', name: 'gumyo.net' },
    { key: 'r2', name: 'Cloudflare R2' },
    { key: 'socialLogin', name: 'GitHub, Google' },
] as const
const SHARING_ITEMS = ['noSale', 'noTransfer', 'limitedUse'] as const
const RETENTION_SELF_ITEMS = ['profile', 'board', 'relations', 'records', 'extension', 'browser'] as const
const RETENTION_REQUEST_ITEMS = ['account', 'history', 'images'] as const
const ISSUE_LINKS = [
    { labelKey: 'siteIssuesLabel', href: SITE_ISSUES_URL },
    { labelKey: 'extensionIssuesLabel', href: EXTENSION_ISSUES_URL },
] as const
const TITLE_ID = 'privacy-title'

export const PrivacyPolicy: FC = () => {
    const t = useTranslations('privacy')
    const tExtension = useTranslations('extension')

    return (
        <PageFrame title={t('title')} titleTag='p'>
            <LegalDocument
                title={t('title')}
                titleId={TITLE_ID}
                description={t('description')}
                dateLabel=''
                date={t('effectiveDate', { date: EFFECTIVE_DATE })}
                dateTime={PRIVACY_EFFECTIVE_DATE}>
                <p>{t('intro')}</p>
                <LegalSection id='privacy-scope' title={t('scope.title')}>
                    <LegalList items={SCOPE_ITEMS.map((key) => ({ id: key, text: t(`scope.items.${key}`) }))} />
                </LegalSection>
                <LegalSection id='privacy-collected' title={t('collected.title')}>
                    <p>{t('collected.body')}</p>
                    <PrivacyTable
                        columns={[
                            { id: 'when', label: t('collected.columnWhen'), className: 'w-[34%]' },
                            { id: 'what', label: t('collected.columnWhat') },
                        ]}
                        rows={COLLECTED_ROWS.map((key) => ({
                            id: key,
                            cells: [t(`collected.rows.${key}.when`), t(`collected.rows.${key}.what`)],
                        }))}
                    />
                </LegalSection>
                <LegalSection id='privacy-purposes' title={t('purposes.title')}>
                    <LegalList items={PURPOSE_ITEMS.map((key) => ({ id: key, text: t(`purposes.items.${key}`) }))} />
                </LegalSection>
                <LegalSection id='privacy-visibility' title={t('visibility.title')}>
                    <p>{t('visibility.body')}</p>
                    <LegalList items={VISIBILITY_ITEMS.map((key) => ({ id: key, text: t(`visibility.items.${key}`) }))} />
                </LegalSection>
                <LegalSection id='privacy-extension' title={t('extension.title')}>
                    <p>{t('extension.body')}</p>
                    <LegalList
                        title={t('extension.reads.title')}
                        items={EXTENSION_READ_ITEMS.map((key) => ({ id: key, text: t(`extension.reads.items.${key}`) }))}
                    />
                    <LegalList
                        title={t('extension.stores.title')}
                        items={EXTENSION_STORE_ITEMS.map((key) => ({ id: key, text: t(`extension.stores.items.${key}`) }))}
                    />
                    <LegalList
                        title={t('extension.sends.title')}
                        items={EXTENSION_SEND_ITEMS.map((key) => ({ id: key, text: t(`extension.sends.items.${key}`) }))}
                    />
                    <LegalList
                        title={t('extension.never.title')}
                        items={EXTENSION_NEVER_ITEMS.map((key) => ({ id: key, text: t(`extension.never.items.${key}`) }))}
                    />
                </LegalSection>
                <LegalSection id='privacy-browser-storage' title={t('browserStorage.title')}>
                    <p>{t('browserStorage.body')}</p>
                    <PrivacyTable
                        columns={[
                            { id: 'name', label: t('browserStorage.columnName'), className: 'w-[40%]' },
                            { id: 'kind', label: t('browserStorage.columnKind'), className: 'w-[22%]' },
                            { id: 'purpose', label: t('browserStorage.columnPurpose') },
                        ]}
                        rows={BROWSER_STORAGE_ROWS.map(({ name, kind, purpose }) => ({
                            id: name,
                            cells: [
                                <Typography key='name' variant='code' className='box-decoration-clone wrap-anywhere'>
                                    {name}
                                </Typography>,
                                t(`browserStorage.kinds.${kind}`),
                                t(`browserStorage.purposes.${purpose}`),
                            ],
                        }))}
                    />
                    <Typography variant='muted'>{t('browserStorage.note')}</Typography>
                </LegalSection>
                <LegalSection id='privacy-providers' title={t('providers.title')}>
                    <p>{t('providers.body')}</p>
                    <PrivacyTable
                        columns={[
                            { id: 'provider', label: t('providers.columnProvider'), className: 'w-[26%] sm:w-[22%]' },
                            { id: 'role', label: t('providers.columnRole'), className: 'w-[28%]' },
                            { id: 'data', label: t('providers.columnData') },
                        ]}
                        rows={PROVIDER_ROWS.map(({ key, name }) => ({
                            id: key,
                            cells: [name, t(`providers.rows.${key}.role`), t(`providers.rows.${key}.data`)],
                        }))}
                    />
                </LegalSection>
                <LegalSection id='privacy-sharing' title={t('sharing.title')}>
                    <LegalList items={SHARING_ITEMS.map((key) => ({ id: key, text: t(`sharing.items.${key}`) }))} />
                </LegalSection>
                <LegalSection id='privacy-retention' title={t('retention.title')}>
                    <p>{t('retention.body')}</p>
                    <LegalList
                        title={t('retention.self.title')}
                        items={RETENTION_SELF_ITEMS.map((key) => ({ id: key, text: t(`retention.self.items.${key}`) }))}
                    />
                    <LegalList
                        title={t('retention.request.title')}
                        items={RETENTION_REQUEST_ITEMS.map((key) => ({ id: key, text: t(`retention.request.items.${key}`) }))}
                    />
                </LegalSection>
                <LegalSection id='privacy-contact' title={t('contact.title')}>
                    <p>{t('contact.body')}</p>
                    <dl className='flex min-w-0 flex-col gap-2'>
                        <div className='min-w-0'>
                            <Typography asChild variant='muted' className='font-medium'>
                                <dt>{t('contact.emailLabel')}</dt>
                            </Typography>
                            <dd>
                                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                            </dd>
                        </div>
                        {ISSUE_LINKS.map(({ labelKey, href }) => (
                            <div key={labelKey} className='min-w-0'>
                                <Typography asChild variant='muted' className='font-medium'>
                                    <dt>{t(`contact.${labelKey}`)}</dt>
                                </Typography>
                                <dd>
                                    <ExternalAnchor
                                        href={href}
                                        newTabHint={tExtension('newTabHint')}
                                        className='wrap-anywhere [&_svg]:ms-1 [&_svg]:inline [&_svg]:size-3'>
                                        {href}
                                    </ExternalAnchor>
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <Typography variant='muted'>{t('contact.note')}</Typography>
                </LegalSection>
                <LegalSection id='privacy-changes' title={t('changes.title')}>
                    <p>{t('changes.body')}</p>
                </LegalSection>
            </LegalDocument>
        </PageFrame>
    )
}
