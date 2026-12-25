'use client'

import type { ComponentProps, FC } from 'react'
import { Link } from '@shared/i18n/navigation'

export type LocaleLinkProps = ComponentProps<typeof Link>

/**
 * Link that adds the language of the page to `href`. Pass this one as `linkComponent`.
 * The `Link` of `navigation.ts` is a plain function on the server, and a Server Component cannot hand a function to a Client Component.
 */
export const LocaleLink: FC<LocaleLinkProps> = (props) => <Link {...props} />
