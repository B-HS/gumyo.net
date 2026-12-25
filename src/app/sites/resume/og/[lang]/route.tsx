import { OgCard } from '@features/resume/og-card/og-card'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'
import { isResumeLang } from '@shared/resume/constants/site'

const FALLBACK_LANG = 'ko'

export const GET = async (_request: Request, { params }: RouteContext<'/sites/resume/og/[lang]'>) => {
    const { lang } = await params

    return createOgImageResponse(<OgCard lang={isResumeLang(lang) ? lang : FALLBACK_LANG} />)
}
