import type { LinkGroupItem } from '@sharpening/core/components/link-group'
import { SITE_LINK_ICON_COMPONENT } from '@entities/site-settings/site-link-icon.constant'
import { MAILTO_PROTOCOL, type SiteLink } from '@entities/site-settings/site-link.schema'

export const toLinkItem = ({ slug, label, href, icon }: SiteLink) => {
    const Icon = SITE_LINK_ICON_COMPONENT[icon]

    return { id: slug, label, href, icon: <Icon aria-hidden='true' />, isExternal: !href.startsWith(MAILTO_PROTOCOL) } satisfies LinkGroupItem
}
