import { connection } from 'next/server'
import { getMessageTimeline } from '@entities/blog-message/blog-message'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { buildLogJsonLd } from '@features/blog/json-ld/log-json-ld'
import { LOG_COUNT_UNIT } from '@features/blog/log/log-feed.constant'
import { buildLogMetadata } from '@features/blog/seo/log-metadata'
import { LOG_FIRST_PAGE } from '@shared/blog/constants/log-path'
import { CountText } from '@shared/ui/count-text'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { PageBar } from '@shared/ui/page-bar'
import { SiteMain } from '@shared/ui/site-main'
import { LogBoard } from '@widgets/blog/log/log-board'
import { LogProfile } from '@widgets/blog/log/log-profile'

export const generateMetadata = async () => {
    await connection()

    return buildLogMetadata(LOG_FIRST_PAGE, await getSiteSettings())
}

const LogPage = async () => {
    await connection()

    const [timeline, siteSettings] = await Promise.all([getMessageTimeline(), getSiteSettings()])

    return (
        <SiteMain data-page='log'>
            <JsonLdScript graph={buildLogJsonLd(timeline.content, LOG_FIRST_PAGE, siteSettings)} />
            <PageBar eyebrow='LOG' title='로그' count={<CountText value={timeline.totalElements} unit={LOG_COUNT_UNIT} />} />
            <LogProfile siteSettings={siteSettings} />
            <LogBoard timeline={timeline} />
        </SiteMain>
    )
}

export default LogPage
