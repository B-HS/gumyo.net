'use client'

import Link from 'next/link'
import type { ComponentProps, FC } from 'react'

export type HomeLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href?: string }

export const HomeLink: FC<HomeLinkProps> = ({ href = '/', ...props }) => <Link {...props} href={href} prefetch={false} />
