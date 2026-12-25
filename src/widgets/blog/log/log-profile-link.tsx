import type { FC, PropsWithChildren } from 'react'

export type LogProfileLinkProps = PropsWithChildren<{ href: string }>

export const LogProfileLink: FC<LogProfileLinkProps> = ({ href, children }) => (
    <a
        href={href}
        target='_blank'
        rel='noopener noreferrer'
        className='underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground'>
        {children}
    </a>
)
