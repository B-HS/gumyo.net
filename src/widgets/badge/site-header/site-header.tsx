import type { FC, ReactNode } from 'react'
import { SITES } from '@shared/constants/site'
import en from '@shared/messages/common/en.json'
import { BrandLink } from '@shared/ui/brand-link'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

type BadgeSiteHeaderProps = { isHeading?: boolean; children?: ReactNode; end?: ReactNode }

const THEME_LABELS = { system: en.themeSystem, light: en.themeLight, dark: en.themeDark, action: en.themeAction }

export const BadgeSiteHeader: FC<BadgeSiteHeaderProps> = ({ isHeading = false, children, end }) => {
    const brand = <BrandLink name={SITES.badge.name} className='w-auto md:w-rail' />

    return (
        <SiteHeader
            brand={isHeading ? <h1 className='flex h-full shrink-0'>{brand}</h1> : brand}
            end={
                <>
                    {end}
                    <ThemeButton labels={THEME_LABELS} line='start' isWide />
                </>
            }>
            {children}
        </SiteHeader>
    )
}
