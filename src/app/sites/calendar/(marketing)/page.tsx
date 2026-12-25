import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { FeatureGrid } from '@features/landing/feature-grid'
import { LandingHero } from '@features/landing/landing-hero'
import { LandingSplit } from '@features/landing/landing-split'
import { HOME_FEATURES } from '@shared/calendar/constants/marketing'
import { CALENDAR_OG_IMAGE } from '@shared/calendar/constants/og-image'
import { CALENDAR_DESCRIPTION } from '@shared/calendar/constants/site-description'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { getSiteConfig } from '@shared/constants/site'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { Section } from '@shared/ui/section'
import { StartLink } from '@widgets/calendar/start-link/start-link'

const { featureTitle, startFree, learnMore } = CALENDAR_MESSAGES.marketing

export const metadata = createPageMetadata('calendar', {
    path: '/',
    title: { absolute: getSiteConfig('calendar').name },
    description: CALENDAR_DESCRIPTION,
    image: CALENDAR_OG_IMAGE,
})

const HomePage = () => (
    <LandingSplit
        className='flex-1'
        start={
            <LandingHero
                eyebrow='CALENDAR'
                title='당신의 시간을 깔끔하게'
                tagline='CalDAV · ICS · 오픈 스탠다드'
                description='드래그로 일정을 옮기고, 늘리고, 관리하세요. CalDAV로 어디서든 동기화됩니다.'
                actions={
                    <>
                        <Button asChild size='lg'>
                            <StartLink>{startFree}</StartLink>
                        </Button>
                        <Button asChild size='lg' variant='outline'>
                            <Link href='/about'>{learnMore}</Link>
                        </Button>
                    </>
                }
            />
        }>
        <Section eyebrow='FEATURES' title={featureTitle} className='flex-1'>
            <FeatureGrid items={HOME_FEATURES} className='sm:grid-cols-3' />
        </Section>
    </LandingSplit>
)

export default HomePage
