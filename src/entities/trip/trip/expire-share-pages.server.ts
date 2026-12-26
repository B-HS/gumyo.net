import 'server-only'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'

const SHARE_PAGES = ['/[locale]/(shell)/s/[slug]', '/[locale]/(print)/s/[slug]/print']

/** Drops the shared pages that the browser of the visitor keeps, so going back shows what was just saved. Call it in a Server Action. The page that called it is drawn again. */
export const expireSharePages = () => {
    for (const page of SHARE_PAGES) revalidateSitePath('trip', page, 'page')
}

/** Picks what runs after a trip was saved. A trip that is not public has no shared page, and drawing the editor again would only delay the answer. */
export const expireSharePagesIf = (isPublic: boolean) => (isPublic ? expireSharePages : undefined)
