import type { FC, PropsWithChildren } from 'react'
import { HomeLink } from '@features/luck/episode-link/home-link'
import { KOREAN_THEME_LABELS } from '@shared/constants/korean-theme-labels'
import { SITES } from '@shared/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

export const LuckHeader: FC<PropsWithChildren> = ({ children }) => (
    <SiteHeader
        brand={<BrandLink name={SITES.luck.name} linkComponent={HomeLink} className='w-auto md:w-rail' />}
        end={<ThemeButton labels={KOREAN_THEME_LABELS} line='start' isWide />}>
        {children}
    </SiteHeader>
)
