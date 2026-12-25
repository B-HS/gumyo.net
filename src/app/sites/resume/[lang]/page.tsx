import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { webResumeQueryOptions } from '@entities/web-resume/web-resume.api'
import { getWebResume } from '@entities/web-resume/web-resume.server'
import { createResumeJsonLd } from '@features/resume/json-ld/create-resume-json-ld'
import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { OG_IMAGE_ALT } from '@shared/resume/constants/seo'
import { isResumeLang, RESUME_LOCALE_BY_LANG } from '@shared/resume/constants/site'
import { getSiteOrigin } from '@shared/server/site-origin'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { ResumeEditor } from '@widgets/resume/resume-editor/resume-editor'

type ResumePageProps = Pick<PageProps<'/sites/resume/[lang]'>, 'params'>

export const generateMetadata = async ({ params }: ResumePageProps) => {
    const { lang } = await params
    if (!isResumeLang(lang)) return {}

    const resume = await getWebResume().catch(() => null)
    if (!resume) return {}

    const { seo } = resume.webResume

    return createPageMetadata('resume', {
        path: '/',
        locale: RESUME_LOCALE_BY_LANG[lang],
        title: { absolute: seo.title[lang] },
        description: seo.description[lang],
        image: { url: `/og/${lang}`, ...OG_IMAGE_SIZE.card, alt: OG_IMAGE_ALT, type: 'image/png' },
        openGraph: { type: 'profile', firstName: 'Hyunseok', lastName: 'Byun', username: 'B-HS' },
    })
}

const ResumePage: FC<ResumePageProps> = async ({ params }) => {
    const { lang } = await params
    if (!isResumeLang(lang)) notFound()

    const queryClient = getQueryClient()
    const resume = await queryClient.fetchQuery(webResumeQueryOptions(getWebResume))

    return (
        <>
            <JsonLdScript graph={createResumeJsonLd(resume, lang, getSiteOrigin('resume'))} />
            <main>
                <HydrationBoundary state={dehydrate(queryClient)}>
                    <ResumeEditor lang={lang} />
                </HydrationBoundary>
            </main>
        </>
    )
}

export default ResumePage
