import type { FC } from 'react'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { toLinkItem } from '@features/blog/site-link/to-link-item'
import { SiteFooter } from '@features/site-footer/site-footer'

const NEW_TAB_HINT = '(새 탭에서 열림)'

const ABOUT_SECTION = {
    id: 'about',
    eyebrow: 'ABOUT',
    title: '소개',
    gridClassName: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-1',
    hostClassName: 'lg:block',
} as const

const TOOLS_SECTION = {
    id: 'tools',
    eyebrow: 'TOOLS',
    title: '도구',
    gridClassName: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5',
    hostClassName: 'xl:block',
} as const

export const BlogSiteFooter: FC = async () => {
    const { profile, about, tools } = await getSiteSettings()

    return (
        <SiteFooter
            owner={profile.name}
            sections={[
                { ...ABOUT_SECTION, links: about.map(toLinkItem) },
                { ...TOOLS_SECTION, links: tools.map(toLinkItem) },
            ]}
            newTabHint={NEW_TAB_HINT}
        />
    )
}
