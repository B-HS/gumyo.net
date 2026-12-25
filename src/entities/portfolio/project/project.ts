import 'server-only'
import { z } from 'zod'
import bblog from '@entities/portfolio/project/data/01-bblog.json'
import kataru from '@entities/portfolio/project/data/02-kataru.json'
import badge from '@entities/portfolio/project/data/03-badge.json'
import naverWebtoonBookmarker from '@entities/portfolio/project/data/04-naver-webtoon-bookmarker.json'
import scrollbarToc from '@entities/portfolio/project/data/05-scrollbar-toc.json'
import snowby from '@entities/portfolio/project/data/06-snowby.json'
import trender from '@entities/portfolio/project/data/07-trender.json'
import calendar from '@entities/portfolio/project/data/08-calendar.json'
import esp32Weather from '@entities/portfolio/project/data/09-esp32-weather.json'
import bHub from '@entities/portfolio/project/data/10-b-hub.json'
import bdminVue from '@entities/portfolio/project/data/11-bdmin-vue.json'
import flunti from '@entities/portfolio/project/data/12-flunti.json'
import eduops from '@entities/portfolio/project/data/13-eduops.json'
import designSystem from '@entities/portfolio/project/data/14-design-system.json'
import llmDocument from '@entities/portfolio/project/data/15-llm-document.json'
import designStudio from '@entities/portfolio/project/data/16-design-studio.json'
import innerAdmin from '@entities/portfolio/project/data/17-inner-admin.json'
import logispro from '@entities/portfolio/project/data/18-logispro.json'
import rBms from '@entities/portfolio/project/data/19-r-bms.json'
import { type Project, projectSchema } from '@entities/portfolio/project/project.schema'
import { getSiteRoot } from '@shared/constants/site'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

const KIND_ORDER = ['product', 'toy'] as const satisfies readonly Project['kind'][]

const PROJECTS = z
    .array(projectSchema)
    .parse([
        bblog,
        kataru,
        badge,
        naverWebtoonBookmarker,
        scrollbarToc,
        snowby,
        trender,
        calendar,
        esp32Weather,
        bHub,
        bdminVue,
        flunti,
        eduops,
        designSystem,
        llmDocument,
        designStudio,
        innerAdmin,
        logispro,
        rBms,
    ])
    .toSorted((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.order - b.order)

/** Lists every project in display order, products before toys. */
export const getProjects = () => PROJECTS

export const getProjectsByKind = (kind: Project['kind']) => PROJECTS.filter((project) => project.kind === kind)

export const getProject = (slug: string) => PROJECTS.find((project) => project.slug === slug) ?? null

/** Picks the fields of the home card, so that the full text of a project is not sent to the browser. */
export const toProjectCard = ({ slug, category, i18n }: Project, locale: PortfolioLocale) => ({
    slug,
    category,
    title: i18n[locale].title,
    description: i18n[locale].tagline,
})

export type ProjectCardData = ReturnType<typeof toProjectCard>

/**
 * Lists the screenshots in display order. `src` is the internal path that the image optimizer reads.
 * `publicPath` is the address on the site, for metadata and images that are not optimized.
 */
export const getProjectScreenshots = ({ slug, screenshots }: Project) =>
    screenshots.map(({ file, width, height }) => {
        const publicPath = `/${slug}/${file}`
        return { src: `${getSiteRoot('portfolio')}${publicPath}`, publicPath, width, height }
    })

export type ProjectScreenshot = ReturnType<typeof getProjectScreenshots>[number]
