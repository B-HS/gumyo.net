import { SITE_LINK_LIMIT, SITE_LINK_SECTIONS, type SiteLinkSection } from '@entities/site-settings/site-link.schema'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import type { AdminSiteSettings, SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'

type SiteLinkInput = SiteSettingsSaveRequest['about'][number]

export type SiteLinkValues = Omit<SiteLinkInput, 'id'> & { section: SiteLinkSection }

const listInputs = (settings: AdminSiteSettings, section: SiteLinkSection): SiteLinkInput[] =>
    settings[section].map(({ id, label, href, icon, isHide }) => ({ id, label, href, icon, isHide }))

const listOtherInputs = (settings: AdminSiteSettings, section: SiteLinkSection, linkId: number) =>
    listInputs(settings, section).filter(({ id }) => id !== linkId)

const createRequest = (
    settings: AdminSiteSettings,
    linkId: number,
    links: Pick<SiteSettingsSaveRequest, SiteLinkSection>,
): SiteSettingsSaveRequest => ({
    version: settings.version,
    profile: settings.profile ?? DEFAULT_SITE_PROFILE,
    ...links,
    ...(settings.invalid?.some(({ id }) => id === linkId) ? { removeInvalidIds: [linkId] } : {}),
})

const findSection = (settings: AdminSiteSettings, linkId: number) =>
    SITE_LINK_SECTIONS.find((section) => settings[section].some(({ id }) => id === linkId))

/** Finds a link among the shown ones, with its place in the section, and then among those that break the rules. `null` when there is none. */
export const findSiteLink = (settings: AdminSiteSettings, linkId: number) => {
    const section = findSection(settings, linkId)
    if (section !== undefined) {
        const links = settings[section]
        const index = links.findIndex(({ id }) => id === linkId)
        const place = {
            index: index + 1,
            total: links.length,
            previousId: links.slice(0, index).at(-1)?.id ?? null,
            nextId: links.slice(index + 1).at(0)?.id ?? null,
        }

        return { ...links[index], section, reason: null, place }
    }

    const invalidLink = settings.invalid?.find(({ id }) => id === linkId)
    return invalidLink ? { ...invalidLink, place: null } : null
}

export type FoundSiteLink = NonNullable<ReturnType<typeof findSiteLink>>

/** Sections that have no room for this link. */
export const listFullSections = (settings: AdminSiteSettings, linkId: number) =>
    SITE_LINK_SECTIONS.filter((section) => listOtherInputs(settings, section, linkId).length >= SITE_LINK_LIMIT.PER_SECTION)

/**
 * Save request that changes one link and sends everything else as it was read.
 * A link that moves to another section becomes its last one. One that broke the rules, or was deleted meanwhile, is added as a new link.
 */
export const createSiteLinkChange = (settings: AdminSiteSettings, linkId: number, { section, ...values }: SiteLinkValues) => {
    const isSameSection = findSection(settings, linkId) === section
    const isStored = findSection(settings, linkId) !== undefined
    const createLinks = (target: SiteLinkSection) => {
        if (target !== section) return listOtherInputs(settings, target, linkId)
        if (isSameSection) return listInputs(settings, target).map((link) => (link.id === linkId ? { id: linkId, ...values } : link))
        return [...listInputs(settings, target), { id: isStored ? linkId : null, ...values }]
    }

    return createRequest(settings, linkId, { about: createLinks('about'), tools: createLinks('tools') })
}

export const createSiteLinkRemoval = (settings: AdminSiteSettings, linkId: number) =>
    createRequest(settings, linkId, { about: listOtherInputs(settings, 'about', linkId), tools: listOtherInputs(settings, 'tools', linkId) })

/** Number of the link after `createSiteLinkChange` was saved. An added link is the last one of its section. */
export const readSavedLinkId = (saved: AdminSiteSettings, linkId: number, section: SiteLinkSection) =>
    findSection(saved, linkId) === undefined ? saved[section].at(-1)?.id : linkId
