import type { FC } from 'react'
import type { SiteProfile } from '@entities/site-settings/site-settings.schema'
import { fitOgFactValue } from '@features/blog/og/fit-og-fact-value'
import { SITE_OG_IMAGE_SIZE } from '@features/blog/seo/og-image-url'
import { OgFact } from '@features/og/og-fact'
import { OgFrame } from '@features/og/og-frame'
import { OG_FRAME_LAYOUT } from '@features/og/og-frame-layout.constant'
import { BLOG_DESCRIPTION, BLOG_NAME, BRAND_LABEL } from '@shared/blog/constants/owner'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'
import { getSiteOrigin } from '@shared/server/site-origin'

const SITE_KIND = 'BLOG'
const SITE_TITLE_FONT_SIZES = [144, 128, 112] as const
const FACT_LABEL = { AUTHOR: 'AUTHOR', ROLE: 'ROLE', GITHUB: 'GITHUB', BLOG: 'BLOG' } as const
const FLEXIBLE_FACT_COUNT = 2
const FACT_DIVIDER_COUNT = 3
const GITHUB_VALUE_WIDTH =
    (SITE_OG_IMAGE_SIZE.width - OG_THEME.RAIL_WIDTH - OG_THEME.END_CELL_WIDTH - OG_THEME.LINE_WIDTH * FACT_DIVIDER_COUNT) / FLEXIBLE_FACT_COUNT -
    OG_THEME.FACT_PADDING_X * 2

export type OgSiteCardProps = { profile: SiteProfile; githubHref: string | null }

export const OgSiteCard: FC<OgSiteCardProps> = ({ profile, githubHref }) => {
    const github = githubHref ? fitOgFactValue(formatLinkHost(githubHref), GITHUB_VALUE_WIDTH) : null

    return (
        <OgFrame
            brand={BRAND_LABEL}
            size={SITE_OG_IMAGE_SIZE}
            layout={{ ...OG_FRAME_LAYOUT.card, titleFontSizes: SITE_TITLE_FONT_SIZES }}
            eyebrow={profile.tagline}
            kind={SITE_KIND}
            title={BLOG_NAME}
            excerpt={BLOG_DESCRIPTION}
            facts={[
                <OgFact key={FACT_LABEL.AUTHOR} label={FACT_LABEL.AUTHOR} width={OG_THEME.RAIL_WIDTH} isFirst isSans>
                    {profile.name}
                </OgFact>,
                <OgFact key={FACT_LABEL.ROLE} label={FACT_LABEL.ROLE} isSans>
                    {profile.roleLabel}
                </OgFact>,
                ...(github
                    ? [
                          <OgFact key={FACT_LABEL.GITHUB} label={FACT_LABEL.GITHUB} valueFontSize={github.fontSize}>
                              {github.text}
                          </OgFact>,
                      ]
                    : []),
                <OgFact key={FACT_LABEL.BLOG} label={FACT_LABEL.BLOG} width={OG_THEME.END_CELL_WIDTH}>
                    {formatLinkHost(getSiteOrigin('blog'))}
                </OgFact>,
            ]}
        />
    )
}
