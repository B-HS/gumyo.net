import type { Project } from '@entities/portfolio/project/project.schema'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

const DESCRIPTION_MAX_LENGTH = 180
const LINE_BREAKS = /\n+/g
const SLUG_NUMBER = /^\d+-/

/** Texts that name a project outside its page: the metadata, the alternative text of its images and its short name. */
export const getProjectSummary = ({ slug, i18n }: Pick<Project, 'slug' | 'i18n'>, locale: PortfolioLocale) => {
    const { title, subtitle, tagline } = i18n[locale]

    return {
        name: slug.replace(SLUG_NUMBER, ''),
        title: `${title} — ${subtitle}`,
        description: tagline.replace(LINE_BREAKS, ' ').slice(0, DESCRIPTION_MAX_LENGTH),
    }
}
