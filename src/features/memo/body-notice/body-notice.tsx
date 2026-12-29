import type { FC, PropsWithChildren } from 'react'

type BodyNoticeProps = PropsWithChildren<{ text: string }>

/** A line over the text about why it is not saved or cannot be changed, with what can be done about it. */
export const BodyNotice: FC<BodyNoticeProps> = ({ text, children }) => (
    <div
        role='alert'
        data-slot='body-notice'
        className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-border bg-muted/30 px-3 py-2 text-xs leading-5'>
        <p className='min-w-0 flex-1 basis-64'>{text}</p>
        {children ? <div className='flex shrink-0 gap-2'>{children}</div> : null}
    </div>
)
