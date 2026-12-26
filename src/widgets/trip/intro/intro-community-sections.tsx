import { getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { readIntroHome } from '@entities/trip/home/home.server'
import { LandingSplit } from '@features/landing/landing-split'
import { LeadText } from '@features/landing/lead-text'
import { BoardLinks } from '@features/trip/community/board-links'
import { PostList } from '@features/trip/community/post-list'
import { PublicTripGrid } from '@features/trip/community/public-trip-grid'
import { Reveal } from '@shared/trip/ui/reveal'
import { LineClipFrame } from '@shared/ui/line-clip-frame'
import { Section } from '@shared/ui/section'

export const IntroCommunitySections: FC = async () => {
    const [t, { recent: trips, posts }] = await Promise.all([getTranslations('intro.community'), readIntroHome()])
    if (trips.length === 0 && posts.length === 0) return null

    return (
        <>
            <Section title={t('tripsTitle')}>
                <LandingSplit
                    start={
                        <Reveal>
                            <LeadText description={t('tripsDescription')} />
                        </Reveal>
                    }>
                    <LineClipFrame>
                        <div className='-mb-px flex flex-col'>
                            <PublicTripGrid trips={trips} headingTag='h3' label={t('tripsTitle')} empty={{ title: t('tripsEmpty') }} />
                        </div>
                    </LineClipFrame>
                </LandingSplit>
            </Section>
            <Section title={t('postsTitle')}>
                <LandingSplit
                    start={
                        <Reveal>
                            <LeadText description={t('postsDescription')} />
                        </Reveal>
                    }>
                    <BoardLinks />
                    <PostList
                        posts={posts}
                        isBoardShown
                        headingTag='h3'
                        label={t('postsTitle')}
                        hasClosingLine={false}
                        empty={{ title: t('postsEmpty') }}
                    />
                </LandingSplit>
            </Section>
        </>
    )
}
