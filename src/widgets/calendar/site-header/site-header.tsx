import type { FC } from 'react'
import { SiteNav } from '@features/site-header/site-nav.client'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { getSiteConfig } from '@shared/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { SiteHeader as SiteHeaderFrame } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'
import { AccountCell } from '@widgets/calendar/account-cell/account-cell'

const { about, navigation, theme } = CALENDAR_MESSAGES.header
const NAV_ITEMS = [{ href: '/about', label: about }]

export const SiteHeader: FC = () => (
    <SiteHeaderFrame
        brand={<BrandLink name={getSiteConfig('calendar').name} />}
        end={
            <>
                <ThemeButton labels={theme} />
                <AccountCell />
            </>
        }>
        <SiteNav label={navigation} items={NAV_ITEMS} />
    </SiteHeaderFrame>
)
