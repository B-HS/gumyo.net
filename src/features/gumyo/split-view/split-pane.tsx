import type { FC } from 'react'
import { PageFrame, type PageFrameProps } from '@features/app-shell/page-frame'

export type SplitPaneProps = Omit<PageFrameProps, 'back'> & {
    label: string
    /** Link back to the list. It is shown only below 1024px, where the list is hidden. */
    back?: PageFrameProps['back']
}

/**
 * One side of `SplitView` with its own title bar, scroll area and bottom bar.
 */
export const SplitPane: FC<SplitPaneProps> = ({ label, ...frame }) => (
    <section aria-label={label} data-slot='split-pane' className='flex min-w-0 flex-1 md:min-h-0 lg:**:data-[slot=page-bar-back]:hidden'>
        <PageFrame {...frame} />
    </section>
)
