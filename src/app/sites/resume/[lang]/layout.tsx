import { Noto_Sans_KR } from 'next/font/google'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/resume/globals.css'
import { LanguageSwitch } from '@features/resume/language-switch/language-switch'
import { SiteAnalytics } from '@features/site-analytics/site-analytics.client'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { FLOATING_CLASS } from '@shared/resume/constants/floating-class'
import { RESUME_MESSAGES } from '@shared/resume/constants/messages'
import { isResumeLang, RESUME_LOCALE_BY_LANG } from '@shared/resume/constants/site'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { SiteDocument } from '@shared/ui/site-document'

type ResumeLayoutProps = LayoutProps<'/sites/resume/[lang]'>

const GA_MEASUREMENT_ID = 'G-KGC00H13QZ'

const TOASTER = { offset: { top: '24px' }, mobileOffset: { top: '24px' }, className: FLOATING_CLASS }

const notoSans = Noto_Sans_KR({ subsets: ['latin'], variable: '--font-noto-sans-kr' })

export const viewport = { themeColor: '#ffffff' }

export const generateMetadata = async ({ params }: Pick<ResumeLayoutProps, 'params'>) => {
    const { lang } = await params

    return createRootMetadata('resume', {
        locale: isResumeLang(lang) ? RESUME_LOCALE_BY_LANG[lang] : undefined,
        overrides: {
            category: 'technology',
            referrer: 'origin-when-cross-origin',
            formatDetection: { address: false, email: false, telephone: false },
        },
    })
}

const RootLayout: FC<ResumeLayoutProps> = async ({ children, params }) => {
    const { lang } = await params
    if (!isResumeLang(lang)) notFound()

    const locale = RESUME_LOCALE_BY_LANG[lang]
    const { goToTop, languages, notifications, closeNotification } = RESUME_MESSAGES[lang]

    return (
        <SiteDocument
            lang={locale}
            fixedTheme='light'
            className={`${notoSans.variable} scroll-pt-0 bg-card`}
            bodyClassName='max-w-3xl mx-auto min-h-dvh w-full bg-card antialiased'>
            <SiteProviders
                theme={null}
                hasQuery
                toaster={TOASTER}
                sharpening={{ locale, labels: { toaster: { containerAriaLabel: notifications, close: closeNotification } } }}>
                {children}
                <LanguageSwitch lang={lang} label={languages} />
                <div className={FLOATING_CLASS}>
                    <PageScrollTools goToTopLabel={goToTop} />
                </div>
            </SiteProviders>
            <SiteAnalytics site='resume' measurementId={GA_MEASUREMENT_ID} />
        </SiteDocument>
    )
}

export default RootLayout
