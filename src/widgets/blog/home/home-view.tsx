import type { FC } from 'react'
import { SiteMain } from '@shared/ui/site-main'
import { HomeLatestSection } from '@widgets/blog/home/home-latest-section'
import { HomeLayout } from '@widgets/blog/home/home-layout'
import { HomeLogSection } from '@widgets/blog/home/home-log-section'
import { HomeNoticeSection } from '@widgets/blog/home/home-notice-section'
import { HomeTagSection } from '@widgets/blog/home/home-tag-section'
import { HomeTopicSection } from '@widgets/blog/home/home-topic-section'
import { HOME_LOG_LIMIT, HOME_LOG_MAX_LIMIT, HOME_NOTICE_LIMIT, HOME_TOPIC_BASE_COUNT } from '@widgets/blog/home/home-layout.constant'
import type { loadHome } from '@widgets/blog/home/load-home'
import { BlogSiteFooter } from '@widgets/blog/site-footer/site-footer'

const FULL_ROW_CLASS = 'md:col-span-2'

type HomeViewProps = {
    home: Awaited<ReturnType<typeof loadHome>>
    tagline: string
}

export const HomeView: FC<HomeViewProps> = ({ home: { notices, recent, topics, tags, logs, logTotal }, tagline }) => {
    const hasTopics = topics.length > 0
    const hasLogs = logs.length > 0
    const hasTags = tags.length > 0
    const hasMore = hasTopics || hasLogs || hasTags
    const pairedRowClass = hasTopics && hasLogs ? undefined : FULL_ROW_CLASS
    const logShortfall = Math.max(0, HOME_NOTICE_LIMIT - notices.data.length) + Math.max(0, HOME_TOPIC_BASE_COUNT - topics.length)
    const logLimit = Math.min(HOME_LOG_MAX_LIMIT, HOME_LOG_LIMIT + logShortfall)

    return (
        <>
            <SiteMain data-page='home'>
                <HomeLayout
                    tagline={tagline}
                    renderNotice={
                        notices.data.length > 0
                            ? (className) => <HomeNoticeSection posts={notices.data} total={notices.pagination.total} className={className} />
                            : undefined
                    }
                    latest={
                        <HomeLatestSection posts={recent.data} total={notices.pagination.total + recent.pagination.total} isStackEnd={!hasMore} />
                    }
                    more={
                        hasMore ? (
                            <>
                                {hasTopics ? <HomeTopicSection categories={topics} className={pairedRowClass} /> : null}
                                {hasLogs ? <HomeLogSection messages={logs.slice(0, logLimit)} total={logTotal} className={pairedRowClass} /> : null}
                                {hasTags ? <HomeTagSection tags={tags} className={FULL_ROW_CLASS} /> : null}
                            </>
                        ) : null
                    }
                />
            </SiteMain>
            <BlogSiteFooter />
        </>
    )
}
