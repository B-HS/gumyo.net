import { z } from 'zod'
import {
    MAILTO_PROTOCOL,
    SITE_LINK_INPUT_SCHEMA,
    SITE_LINK_LIMIT,
    SITE_LINK_SECTIONS,
    siteLinkIconSchema,
    type SiteLinkSection,
} from '@entities/site-settings/site-link.schema'
import type { FoundSiteLink } from '@widgets/gumyo/site-link-detail/change-site-link'

const HREF_MESSAGE = {
    about: 'https:// 주소나 mailto: 로 시작하는 이메일을 입력하세요.',
    tools: 'https:// 로 시작하는 주소를 입력하세요.',
} as const satisfies Record<SiteLinkSection, string>

const isAllowedHref = (section: SiteLinkSection, href: string) => {
    if (!SITE_LINK_INPUT_SCHEMA[section].shape.href.safeParse(href).success) return false

    const { protocol, pathname } = new URL(href)
    return protocol !== MAILTO_PROTOCOL || z.email().safeParse(pathname).success
}

/** @param fullSections - sections that have no room for this link */
export const createSiteLinkFormSchema = (fullSections: readonly SiteLinkSection[]) =>
    z
        .object({
            section: z
                .string()
                .pipe(z.enum(SITE_LINK_SECTIONS, { error: '구역을 고르세요.' }))
                .refine((section) => !fullSections.includes(section), {
                    error: `이 구역에는 링크가 이미 ${SITE_LINK_LIMIT.PER_SECTION}개 있습니다.`,
                }),
            label: z
                .string()
                .trim()
                .min(1, { error: '이름을 입력하세요.' })
                .max(SITE_LINK_LIMIT.LABEL_MAX, { error: `이름은 ${SITE_LINK_LIMIT.LABEL_MAX}자까지 쓸 수 있습니다.` }),
            href: z
                .string()
                .trim()
                .min(1, { error: '주소를 입력하세요.' })
                .max(SITE_LINK_LIMIT.HREF_MAX, { error: `주소는 ${SITE_LINK_LIMIT.HREF_MAX}자까지 쓸 수 있습니다.` }),
            icon: z.string().pipe(z.enum(siteLinkIconSchema.options, { error: '아이콘을 고르세요.' })),
            isHide: z.boolean(),
        })
        .superRefine(({ section, href }, context) => {
            const isChecked = href.length > 0 && href.length <= SITE_LINK_LIMIT.HREF_MAX
            if (isChecked && !isAllowedHref(section, href)) context.addIssue({ code: 'custom', path: ['href'], message: HREF_MESSAGE[section] })
        })

export type SiteLinkFormInput = z.input<ReturnType<typeof createSiteLinkFormSchema>>
export type SiteLinkFormOutput = z.output<ReturnType<typeof createSiteLinkFormSchema>>

const isKnownSection = (section: string) => SITE_LINK_SECTIONS.some((known) => known === section)

/** Values of the form. A section or an icon that the rules do not know is left for the user to pick. */
export const toSiteLinkFormInput = ({ section, label, href, icon, isHide }: FoundSiteLink): SiteLinkFormInput => ({
    section: isKnownSection(section) ? section : '',
    label,
    href,
    icon: siteLinkIconSchema.safeParse(icon).data ?? '',
    isHide,
})

export const isSameSiteLink = (left: SiteLinkFormInput, right: SiteLinkFormInput) =>
    left.section === right.section &&
    left.label.trim() === right.label.trim() &&
    left.href.trim() === right.href.trim() &&
    left.icon === right.icon &&
    left.isHide === right.isHide
