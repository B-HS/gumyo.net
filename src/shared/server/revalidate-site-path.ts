import 'server-only'
import { revalidatePath } from 'next/cache'
import { getSiteRoot, type SiteId } from '@shared/constants/site'

export const revalidateSitePath = (site: SiteId, routePath: string, type?: 'page' | 'layout') =>
    revalidatePath(`${getSiteRoot(site)}${routePath === '/' ? '' : routePath}`, type)
