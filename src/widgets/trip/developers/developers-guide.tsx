import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { CodeBlock } from '@sharpening/core/components/code-block'
import { Typography } from '@sharpening/core/components/typography'
import { FeatureGrid } from '@features/landing/feature-grid'
import { LandingHero } from '@features/landing/landing-hero'
import { LandingSplit } from '@features/landing/landing-split'
import { SITES } from '@shared/constants/site'
import { Link } from '@shared/i18n/navigation'
import { API_TOKEN_PREFIX, API_TOKEN_SCOPES } from '@shared/trip/constants/developer-api'
import { DEVELOPER_API_SETTINGS_PATH, LOGIN_PATH } from '@shared/trip/constants/route'
import { SectionBar } from '@shared/ui/section-bar'

const QUICKSTART_TITLE_ID = 'developers-quickstart'
const OPENAPI_PATH = '/api/v1/openapi.json'
const REQUEST_EXAMPLE = `curl ${SITES.trip.origin}/api/v1/trips \\\n  -H 'Authorization: Bearer ${API_TOKEN_PREFIX}REDACTED'`
const AUTHORIZATION_EXAMPLE = `Authorization: Bearer ${API_TOKEN_PREFIX}…`
const SCOPES_EXAMPLE = API_TOKEN_SCOPES.join(' · ')
const INLINE_CODE_CLASS = 'self-start box-decoration-clone wrap-anywhere'

export const DevelopersGuide: FC = () => {
    const t = useTranslations('developerPortal')

    return (
        <>
            <LandingSplit
                className='xl:border-b xl:border-border'
                start={
                    <LandingHero
                        eyebrow='TRIP / API V1'
                        title={t('title')}
                        description={t('description')}
                        actions={
                            <>
                                <Button asChild size='lg'>
                                    <a href={OPENAPI_PATH}>{t('openapi')}</a>
                                </Button>
                                <Button asChild size='lg' variant='outline'>
                                    <Link href={LOGIN_PATH}>{t('getStarted')}</Link>
                                </Button>
                                <Button asChild size='lg' variant='outline'>
                                    <Link href={DEVELOPER_API_SETTINGS_PATH}>{t('manageTokens')}</Link>
                                </Button>
                            </>
                        }
                    />
                }>
                <section aria-labelledby={QUICKSTART_TITLE_ID} className='flex min-w-0 flex-1 flex-col bg-card'>
                    <SectionBar title={t('quickstartTitle')} titleId={QUICKSTART_TITLE_ID} />
                    <Typography variant='body' className='px-3.5 py-3 text-muted-foreground'>
                        {t('quickstart')}
                    </Typography>
                    <h3 className='sr-only'>{t('examplesTitle')}</h3>
                    <CodeBlock
                        code={REQUEST_EXAMPLE}
                        language='bash'
                        hasLineNumbers={false}
                        isHighlighted={false}
                        className='min-w-0 border-0 border-b'
                    />
                </section>
            </LandingSplit>
            <FeatureGrid
                className='md:grid-cols-2 xl:grid-cols-3 min-[120rem]:grid-cols-5'
                items={[
                    {
                        id: 'authentication',
                        headingTag: 'h2',
                        title: t('authenticationTitle'),
                        description: t('authentication'),
                        children: (
                            <Typography variant='code' className={INLINE_CODE_CLASS}>
                                {AUTHORIZATION_EXAMPLE}
                            </Typography>
                        ),
                    },
                    {
                        id: 'scopes',
                        headingTag: 'h2',
                        title: t('scopesTitle'),
                        description: t('scopes'),
                        children: (
                            <Typography variant='code' className={INLINE_CODE_CLASS}>
                                {SCOPES_EXAMPLE}
                            </Typography>
                        ),
                    },
                    { id: 'agent', headingTag: 'h2', title: t('agentTitle'), description: t('agent') },
                    { id: 'safety', headingTag: 'h2', title: t('safetyTitle'), description: t('safety') },
                    { id: 'limits', headingTag: 'h2', title: t('limitsTitle'), description: t('limits') },
                ]}
            />
        </>
    )
}
