import { z } from 'zod'
import { entityIdSchema } from '@shared/api/api-envelope'

export const SITE_LINK_SECTIONS = ['about', 'tools'] as const

export type SiteLinkSection = (typeof SITE_LINK_SECTIONS)[number]

export const SITE_LINK_ICONS = [
    'box',
    'mail',
    'flame',
    'calendar',
    'clover',
    'image',
    'file-text',
    'link',
    'globe',
    'wrench',
    'code',
    'terminal',
    'book-open',
    'database',
    'cloud',
    'music',
    'map',
    'shield',
    'briefcase',
    'scroll-text',
    'github',
    'paperclip',
] as const

export const siteLinkIconSchema = z.enum(SITE_LINK_ICONS)

export type SiteLinkIcon = z.infer<typeof siteLinkIconSchema>

export const FALLBACK_SITE_LINK_ICON = 'link' satisfies SiteLinkIcon

export const SITE_LINK_LIMIT = { LABEL_MAX: 100, HREF_MAX: 500, PER_SECTION: 30 } as const

export const MAILTO_PROTOCOL = 'mailto:'

const ABOUT_LINK_PROTOCOL = /^(https|mailto)$/
const TOOL_LINK_PROTOCOL = /^https$/

export const siteLinkSchema = z.object({
    id: entityIdSchema,
    slug: z.string(),
    label: z.string(),
    href: z.url({ protocol: ABOUT_LINK_PROTOCOL }),
    icon: siteLinkIconSchema.catch(FALLBACK_SITE_LINK_ICON),
    sortOrder: z.number().int(),
})

export type SiteLink = z.infer<typeof siteLinkSchema>

export const adminSiteLinkSchema = siteLinkSchema.extend({ isHide: z.boolean() })

export type AdminSiteLink = z.infer<typeof adminSiteLinkSchema>

export const invalidSiteLinkSchema = z.object({
    id: entityIdSchema,
    slug: z.string(),
    section: z.string(),
    label: z.string(),
    href: z.string(),
    icon: z.string(),
    sortOrder: z.number().int(),
    isHide: z.boolean(),
    reason: z.string(),
})

export type InvalidSiteLink = z.infer<typeof invalidSiteLinkSchema>

const aboutLinkInputSchema = z.object({
    id: entityIdSchema.nullable(),
    label: z.string().trim().min(1).max(SITE_LINK_LIMIT.LABEL_MAX),
    href: z.url({ protocol: ABOUT_LINK_PROTOCOL }).max(SITE_LINK_LIMIT.HREF_MAX),
    icon: siteLinkIconSchema,
    isHide: z.boolean(),
})

/** Input rules of each section. Only the `about` section accepts mail addresses. */
export const SITE_LINK_INPUT_SCHEMA = {
    about: aboutLinkInputSchema,
    tools: aboutLinkInputSchema.extend({ href: z.url({ protocol: TOOL_LINK_PROTOCOL }).max(SITE_LINK_LIMIT.HREF_MAX) }),
} as const satisfies Record<SiteLinkSection, z.ZodType>

/** Whether a link of the section may have this address. After `mailto:` there must be a real mail address. */
export const isSiteLinkHref = (section: SiteLinkSection, href: string) => {
    if (!SITE_LINK_INPUT_SCHEMA[section].shape.href.safeParse(href).success) return false

    const { protocol, pathname } = new URL(href)
    return protocol !== MAILTO_PROTOCOL || z.email().safeParse(pathname).success
}
