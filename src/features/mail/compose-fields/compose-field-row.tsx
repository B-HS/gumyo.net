import type { FC, ReactNode } from 'react'

export type ComposeFieldRowProps = {
    label: string
    htmlFor: string
    trailing?: ReactNode
    children: ReactNode
}

export const ComposeFieldRow: FC<ComposeFieldRowProps> = ({ label, htmlFor, trailing, children }) => (
    <div className='grid min-h-9 shrink-0 grid-cols-[5.5rem_minmax(0,1fr)_auto] items-stretch border-b border-border has-[:is(input,[role=combobox]):focus-visible]:outline has-[:is(input,[role=combobox]):focus-visible]:outline-1 has-[:is(input,[role=combobox]):focus-visible]:-outline-offset-1 has-[:is(input,[role=combobox]):focus-visible]:outline-ring'>
        <label htmlFor={htmlFor} className='flex items-center ps-4 pe-2 text-2xs whitespace-nowrap text-muted-foreground'>
            {label}
        </label>
        <div className='flex min-w-0 items-center'>{children}</div>
        {trailing}
    </div>
)
