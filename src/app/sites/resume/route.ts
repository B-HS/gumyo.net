import { permanentRedirect } from 'next/navigation'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'

export const GET = () => permanentRedirect(getLocalizedPath('resume', '/'))
