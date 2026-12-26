import type { FC, PropsWithChildren, ReactNode } from 'react'

type LoginMethodRowProps = PropsWithChildren<{ title: string; value: string; description?: ReactNode }>

/** One way to sign in. `children` are the buttons that change it. */
export const LoginMethodRow: FC<LoginMethodRowProps> = ({ title, value, description, children }) => (
    <div className='flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border p-3.5 last:border-b-0'>
        <div className='flex min-w-0 flex-col gap-1'>
            <h3 className='text-xs leading-4 font-medium text-foreground'>{title}</h3>
            <p className='text-xs leading-4 wrap-anywhere text-muted-foreground'>{value}</p>
            {description ? <div className='text-2xs leading-4 text-muted-foreground'>{description}</div> : null}
        </div>
        {children ? <div className='flex flex-wrap gap-2'>{children}</div> : null}
    </div>
)
