'use client'

import Link from 'next/link'
import type { ComponentProps, FC } from 'react'

export type EpisodeLinkProps = Omit<ComponentProps<typeof Link>, 'prefetch' | 'scroll'>

export const EpisodeLink: FC<EpisodeLinkProps> = (props) => <Link {...props} prefetch={false} scroll={false} />
