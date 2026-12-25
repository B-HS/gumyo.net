import type { FC, PropsWithChildren, ReactNode } from 'react'

export type ListFrameProps = PropsWithChildren<{ filters: ReactNode }>

/** Filters above a list. The list fades while a filter loads, but not while its next page loads. */
export const ListFrame: FC<ListFrameProps> = ({ filters, children }) => (
    <>
        <div data-slot='list-frame-filters' className='peer/filters flex shrink-0 flex-col'>
            {filters}
        </div>
        <div
            data-slot='list-frame-content'
            className='flex flex-1 flex-col transition-opacity duration-150 ease-standard peer-has-[[aria-busy=true]]/filters:opacity-60 peer-has-[[data-nav-pending]]/filters:opacity-60 has-[[data-nav-pending]]:opacity-60'>
            {children}
        </div>
    </>
)
