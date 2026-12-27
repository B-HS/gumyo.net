import type { FC, PropsWithChildren } from 'react'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { SiteFooter } from '@features/site-footer/site-footer'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { getSiteConfig } from '@shared/constants/site'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { SiteMain } from '@shared/ui/site-main'
import { SiteHeader } from '@widgets/calendar/site-header/site-header'

/** The footer shows the year, so the pages are made again once a day. */
export const revalidate = 86400

const MarketingLayout: FC<PropsWithChildren> = ({ children }) => (
    <>
        <div className='flex min-h-dvh flex-col'>
            <SiteHeader />
            <SiteMain>{children}</SiteMain>
            <SiteFooter owner={getSiteConfig('calendar').name} />
            <GoToTopRail />
        </div>
        <PageScrollTools goToTopLabel={CALENDAR_MESSAGES.common.goToTop} />
    </>
)

export default MarketingLayout
