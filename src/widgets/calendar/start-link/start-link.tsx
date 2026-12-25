'use client'

import Link from 'next/link'
import type { ComponentProps, FC } from 'react'
import { useViewer } from '@entities/auth/session.query'

export type StartLinkProps = Omit<ComponentProps<typeof Link>, 'href'>

export const StartLink: FC<StartLinkProps> = (props) => {
    const { user } = useViewer()

    return <Link {...props} href={user ? '/calendar' : '/login'} />
}
