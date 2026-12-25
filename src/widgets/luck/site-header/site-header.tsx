import type { FC, PropsWithChildren } from 'react'
import { HomeLink } from '@features/luck/episode-link/home-link'
import { SITES } from '@shared/constants/site'
import ko from '@shared/messages/common/ko.json'
import { BrandLink } from '@shared/ui/brand-link'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

const THEME_LABELS = { system: ko.themeSystem, light: ko.themeLight, dark: ko.themeDark, action: ko.themeAction }

export const LuckHeader: FC<PropsWithChildren> = ({ children }) => (
    <SiteHeader
        brand={<BrandLink name={SITES.luck.name} linkComponent={HomeLink} className='w-auto md:w-rail' />}
        end={<ThemeButton labels={THEME_LABELS} line='start' isWide />}>
        {children}
    </SiteHeader>
)
