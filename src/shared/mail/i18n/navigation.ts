import { createSiteNavigation } from '@shared/i18n/navigation'
import { mailRouting } from '@shared/mail/i18n/routing'

export { usePathname } from '@shared/i18n/navigation'

export const { Link, redirect, useRouter } = createSiteNavigation(mailRouting)
