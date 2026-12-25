import { Noto_Sans_KR } from 'next/font/google'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/resume/globals.css'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { isResumeLang, RESUME_LOCALE_BY_LANG } from '@shared/resume/constants/site'
import { SiteDocument } from '@shared/ui/site-document'

type ResumeLayoutProps = LayoutProps<'/sites/resume/[lang]'>

const TOASTER = { offset: { top: '24px' }, mobileOffset: { top: '24px' } }

const notoSans = Noto_Sans_KR({ subsets: ['latin'], variable: '--font-noto-sans-kr' })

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

    return (
        <SiteDocument
            lang={RESUME_LOCALE_BY_LANG[lang]}
            fixedTheme='light'
            className={notoSans.variable}
            bodyClassName='max-w-3xl mx-auto min-h-dvh w-full antialiased'>
            <SiteProviders theme={null} hasQuery toaster={TOASTER}>
                {children}
            </SiteProviders>
        </SiteDocument>
    )
}

export default RootLayout
