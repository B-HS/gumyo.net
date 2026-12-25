import { getProjects } from '@entities/portfolio/project/project'
import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'

const sitemap = () => ['/', ...getProjects().map(({ slug }) => `/${slug}`)].flatMap((path) => createSitemapEntries('portfolio', path))

export default sitemap
