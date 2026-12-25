import { MAILTO_PROTOCOL } from '@entities/site-settings/site-link.schema'
import type { SiteSettings } from '@entities/site-settings/site-settings'
import { HOME_PATH, SITE_LANGUAGE } from '@features/blog/seo/seo.constant'
import { BLOG_DESCRIPTION, BLOG_NAME } from '@shared/blog/constants/owner'
import ownerProfileImage from '@shared/blog/lib/images/profile.jpeg'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { createBreadcrumbNode, createPersonNode, createWebSiteNode } from '@shared/lib/seo/json-ld-nodes'

type BreadcrumbPage = { name: string; path: string }

export type JsonLdSiteSource = Pick<SiteSettings, 'profile' | 'about'>

export const getWebSiteReference = () => ({ '@id': `${getBlogUrl(HOME_PATH)}/#website` })

export const getOwnerReference = () => ({ '@id': `${getBlogUrl(HOME_PATH)}/#owner` })

export const getWebSite = () => ({ url: getBlogUrl(HOME_PATH), name: BLOG_NAME })

export const buildSiteNodes = ({ profile, about }: JsonLdSiteSource) => [
    createWebSiteNode({
        ...getWebSite(),
        alternateName: `${profile.name} — ${profile.tagline}`,
        description: BLOG_DESCRIPTION,
        inLanguage: SITE_LANGUAGE,
        publisher: getOwnerReference(),
    }),
    createPersonNode({
        ...getOwnerReference(),
        name: profile.name,
        alternateName: profile.handle,
        url: getBlogUrl(HOME_PATH),
        image: getBlogUrl(ownerProfileImage.src),
        jobTitle: profile.roleLabel,
        sameAs: about.filter(({ href }) => !href.startsWith(MAILTO_PROTOCOL)).map(({ href }) => href),
    }),
]

export const buildBreadcrumbNode = (id: string, pages: readonly BreadcrumbPage[]) =>
    createBreadcrumbNode({ id, items: pages.map(({ name, path }) => ({ name, url: getBlogUrl(path) })) })
