import type { FC } from 'react'
import { SiteNav } from '@features/site-header/site-nav.client'
import { KOREAN_THEME_LABELS } from '@shared/constants/korean-theme-labels'
import { SITES } from '@shared/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'
import { AccountNav } from '@widgets/trender/site-header/account-nav.client'

const NAV_ITEMS = [
    { href: '/article', label: '기사', shouldMatchPrefix: true },
    { href: '/vendor', label: '기업', shouldMatchPrefix: true },
]
export const TrenderHeader: FC = () => (
    <SiteHeader
        brand={<BrandLink name={SITES.trender.name} />}
        end={
            <AccountNav>
                <ThemeButton labels={KOREAN_THEME_LABELS} isWide />
            </AccountNav>
        }>
        <SiteNav label='주 메뉴' items={NAV_ITEMS} />
    </SiteHeader>
)
