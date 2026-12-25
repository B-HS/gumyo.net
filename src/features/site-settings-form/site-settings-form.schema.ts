import { z } from 'zod'
import { formatLabel } from '@sharpening/core/lib/labels'
import {
    type AdminSiteLink,
    FALLBACK_SITE_LINK_ICON,
    SITE_LINK_INPUT_SCHEMA,
    SITE_LINK_LIMIT,
    SITE_LINK_SECTIONS,
    siteLinkIconSchema,
    type SiteLinkSection,
} from '@entities/site-settings/site-link.schema'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import {
    type AdminSiteSettings,
    hasControlCharacter,
    SITE_PROFILE_LIMIT,
    type SiteProfile,
    type SiteSettingsSaveRequest,
} from '@entities/site-settings/site-settings.schema'
import { isDateOnly } from '@shared/lib/date-only'

const siteSettingsErrorCodeSchema = z.enum([
    'profileEmpty',
    'profileTooLong',
    'profileControlCharacter',
    'startedOnInvalid',
    'linkLabelEmpty',
    'linkLabelTooLong',
    'linkHrefEmpty',
    'linkHrefTooLong',
    'aboutHrefInvalid',
    'toolsHrefInvalid',
    'sectionFull',
])

type SiteSettingsErrorCode = z.infer<typeof siteSettingsErrorCodeSchema>

export type SiteSettingsErrorLabels = Record<SiteSettingsErrorCode, string>

export type SiteProfileTextField = Exclude<keyof SiteProfile, 'startedOn'>

export const SITE_PROFILE_TEXT_RULE = {
    name: { isRequired: true, max: SITE_PROFILE_LIMIT.NAME_MAX },
    handle: { isRequired: true, max: SITE_PROFILE_LIMIT.HANDLE_MAX },
    roleLabel: { isRequired: true, max: SITE_PROFILE_LIMIT.ROLE_LABEL_MAX },
    tagline: { isRequired: true, max: SITE_PROFILE_LIMIT.TAGLINE_MAX },
    logBio: { isRequired: false, max: SITE_PROFILE_LIMIT.LOG_BIO_MAX },
    location: { isRequired: false, max: SITE_PROFILE_LIMIT.LOCATION_MAX },
} as const satisfies Record<SiteProfileTextField, { isRequired: boolean; max: number }>

const SITE_PROFILE_TEXT_FIELDS = ['name', 'handle', 'roleLabel', 'tagline', 'logBio', 'location'] as const satisfies readonly SiteProfileTextField[]

const HREF_INVALID_CODE = { about: 'aboutHrefInvalid', tools: 'toolsHrefInvalid' } as const satisfies Record<SiteLinkSection, SiteSettingsErrorCode>

const siteLinkRowSchema = z.object({
    rowKey: z.string(),
    linkId: z.number().nullable(),
    label: z.string(),
    href: z.string(),
    icon: siteLinkIconSchema,
    isHide: z.boolean(),
    isRemoved: z.boolean(),
})

type SiteLinkRow = z.infer<typeof siteLinkRowSchema>

const countCharacters = (value: string) => [...value].length

const readProfileTextError = (field: SiteProfileTextField, value: string): SiteSettingsErrorCode | null => {
    const { isRequired, max } = SITE_PROFILE_TEXT_RULE[field]
    if (isRequired && !value) return 'profileEmpty'
    if (countCharacters(value) > max) return 'profileTooLong'

    return hasControlCharacter(value) ? 'profileControlCharacter' : null
}

const readLinkLabelError = (label: string): SiteSettingsErrorCode | null => {
    if (!label) return 'linkLabelEmpty'

    return countCharacters(label) > SITE_LINK_LIMIT.LABEL_MAX ? 'linkLabelTooLong' : null
}

const readLinkHrefError = (section: SiteLinkSection, href: string): SiteSettingsErrorCode | null => {
    if (!href) return 'linkHrefEmpty'
    if (countCharacters(href) > SITE_LINK_LIMIT.HREF_MAX) return 'linkHrefTooLong'

    return SITE_LINK_INPUT_SCHEMA[section].shape.href.safeParse(href).success ? null : HREF_INVALID_CODE[section]
}

const listActiveRows = <Row extends Pick<SiteLinkRow, 'isRemoved'>>(rows: readonly Row[]) => rows.filter(({ isRemoved }) => !isRemoved)

/** Checks the form with the same rules as the save request. The message of each issue is an error code for `getSiteSettingsErrorText`. */
export const siteSettingsFormSchema = z
    .object({
        profile: z.object({
            name: z.string(),
            handle: z.string(),
            roleLabel: z.string(),
            tagline: z.string(),
            logBio: z.string(),
            startedOn: z.string().nullable(),
            location: z.string(),
        }),
        about: z.array(siteLinkRowSchema),
        tools: z.array(siteLinkRowSchema),
    })
    .superRefine((values, context) => {
        const addError = (path: (string | number)[], message: SiteSettingsErrorCode | null) => {
            if (message) context.addIssue({ code: 'custom', path, message })
        }

        SITE_PROFILE_TEXT_FIELDS.forEach((field) => addError(['profile', field], readProfileTextError(field, values.profile[field].trim())))
        if (values.profile.startedOn !== null && !isDateOnly(values.profile.startedOn)) addError(['profile', 'startedOn'], 'startedOnInvalid')

        SITE_LINK_SECTIONS.forEach((section) => {
            if (listActiveRows(values[section]).length > SITE_LINK_LIMIT.PER_SECTION) addError([section], 'sectionFull')

            values[section].forEach(({ label, href, isRemoved }, index) => {
                if (isRemoved) return

                addError([section, index, 'label'], readLinkLabelError(label.trim()))
                addError([section, index, 'href'], readLinkHrefError(section, href.trim()))
            })
        })
    })

export type SiteSettingsFormValues = z.infer<typeof siteSettingsFormSchema>

/**
 * Turns the message of a form issue into the text to show.
 * @param message - issue message of `siteSettingsFormSchema`
 * @param max - limit of the field, for labels with a `{max}` placeholder
 */
export const getSiteSettingsErrorText = (labels: SiteSettingsErrorLabels, message: string | undefined, max = 0) => {
    const { data: code } = siteSettingsErrorCodeSchema.safeParse(message)

    return code && formatLabel(labels[code], { max })
}

const toRow = ({ id, label, href, icon, isHide }: AdminSiteLink): SiteLinkRow => ({
    rowKey: `link-${id}`,
    linkId: id,
    label,
    href,
    icon,
    isHide,
    isRemoved: false,
})

export const createSiteLinkRow = (): SiteLinkRow => ({
    rowKey: crypto.randomUUID(),
    linkId: null,
    label: '',
    href: '',
    icon: FALLBACK_SITE_LINK_ICON,
    isHide: false,
    isRemoved: false,
})

export const toSiteSettingsFormValues = ({ profile, about, tools }: AdminSiteSettings): SiteSettingsFormValues => ({
    profile: profile ?? DEFAULT_SITE_PROFILE,
    about: about.map(toRow),
    tools: tools.map(toRow),
})

const withSubmittedKeys = (rows: readonly SiteLinkRow[], submittedRows: readonly SiteLinkRow[]) => {
    const submittedKeys = listActiveRows(submittedRows).map(({ rowKey }) => rowKey)

    return rows.map((row, index) => ({ ...row, rowKey: submittedKeys[index] ?? row.rowKey }))
}

/**
 * Values after a save. The rows keep the keys of the rows that were sent, so the inputs on screen stay the same elements and keep the focus.
 * @param saved - answer to the save, with the links in the order they were sent
 * @param submitted - values the save was called with
 */
export const toSavedFormValues = (saved: AdminSiteSettings, submitted: SiteSettingsFormValues): SiteSettingsFormValues => {
    const { profile, about, tools } = toSiteSettingsFormValues(saved)

    return { profile, about: withSubmittedKeys(about, submitted.about), tools: withSubmittedKeys(tools, submitted.tools) }
}

const withSavedIds = (rows: readonly SiteLinkRow[], savedRows: readonly SiteLinkRow[]) => {
    const savedIds = new Map(savedRows.map(({ rowKey, linkId }) => [rowKey, linkId]))

    return rows
        .filter(({ rowKey, isRemoved }) => !isRemoved || savedIds.has(rowKey))
        .map((row) => ({ ...row, linkId: savedIds.get(row.rowKey) ?? null }))
}

/**
 * Keeps the input that changed while a save ran, with the links as that save left them: new links get their id and deleted links are dropped.
 * A deleted link that was restored in the meantime loses its id, so the next save adds it again.
 * @param current - values on screen
 * @param saved - result of `toSavedFormValues`
 */
export const mergeSavedLinks = ({ profile, about, tools }: SiteSettingsFormValues, saved: SiteSettingsFormValues): SiteSettingsFormValues => {
    const savedRows = [...saved.about, ...saved.tools]

    return { profile, about: withSavedIds(about, savedRows), tools: withSavedIds(tools, savedRows) }
}

const toInputs = (rows: readonly SiteLinkRow[]) =>
    listActiveRows(rows).map(({ linkId, label, href, icon, isHide }) => ({ id: linkId, label: label.trim(), href: href.trim(), icon, isHide }))

export const toSiteSettingsSaveRequest = ({ profile, about, tools }: SiteSettingsFormValues, version: string): SiteSettingsSaveRequest => ({
    version,
    profile: {
        name: profile.name.trim(),
        handle: profile.handle.trim(),
        roleLabel: profile.roleLabel.trim(),
        tagline: profile.tagline.trim(),
        logBio: profile.logBio.trim(),
        startedOn: profile.startedOn,
        location: profile.location.trim(),
    },
    about: toInputs(about),
    tools: toInputs(tools),
})
