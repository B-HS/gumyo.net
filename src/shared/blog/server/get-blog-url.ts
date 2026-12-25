import 'server-only'
import { getAbsoluteUrl } from '@shared/lib/seo/localized-url'
import { getSiteOrigin } from '@shared/server/site-origin'

export const getBlogUrl = (pathOrUrl: string) => getAbsoluteUrl('blog', pathOrUrl, { origin: getSiteOrigin('blog') })
