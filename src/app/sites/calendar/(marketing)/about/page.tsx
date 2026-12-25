import { Button } from '@sharpening/core/components/button'
import { FeatureGrid } from '@features/landing/feature-grid'
import { LandingCta } from '@features/landing/landing-cta'
import { LandingHero } from '@features/landing/landing-hero'
import { ABOUT_DETAILS } from '@shared/calendar/constants/marketing'
import { CALENDAR_OG_IMAGE } from '@shared/calendar/constants/og-image'
import { CALENDAR_DESCRIPTION } from '@shared/calendar/constants/site-description'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { StartLink } from '@widgets/calendar/start-link/start-link'

const { startFree, tryNow, freeToUse } = CALENDAR_MESSAGES.marketing
const DETAIL_ITEMS = ABOUT_DETAILS.map((detail) => ({ ...detail, headingTag: 'h2' as const }))

export const metadata = createPageMetadata('calendar', {
    path: '/about',
    title: CALENDAR_MESSAGES.header.about,
    description: CALENDAR_DESCRIPTION,
    image: CALENDAR_OG_IMAGE,
})

const AboutPage = () => (
    <>
        <LandingHero
            title='오픈 스탠다드 위에 세워진 캘린더'
            description='BCalendar는 CalDAV와 ICS 표준을 기반으로 동작합니다. 특정 서비스에 종속되지 않고, 어떤 캘린더 앱과도 호환됩니다.'
            className='border-b border-border'
        />
        <div>
            <FeatureGrid items={DETAIL_ITEMS} className='sm:grid-cols-2 lg:grid-cols-3' />
        </div>
        <LandingCta
            title={tryNow}
            description={freeToUse}
            actions={
                <Button asChild size='lg'>
                    <StartLink>{startFree}</StartLink>
                </Button>
            }
            className='border-y border-border'
        />
    </>
)

export default AboutPage
