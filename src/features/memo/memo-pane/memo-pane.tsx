import type { FC, PropsWithChildren, ReactNode } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { BottomBar } from '@shared/ui/bottom-bar'
import { PageBar, type PageBarProps } from '@shared/ui/page-bar'

type MemoPaneProps = PropsWithChildren<
    Pick<PageBarProps, 'title' | 'lead' | 'end'> & {
        label: string
        trail?: ReactNode
        /** A bar over the content that does not scroll. */
        toolbar?: ReactNode
        status?: ReactNode
        actions?: ReactNode
        /** Takes the place of the bottom bar below 768px. */
        phoneBar?: ReactNode
        /** A new value shows the content from its top. */
        scrollKey?: string
    }
>

/** One column of the app. Only its content scrolls from 768px, and below that the document does, between the two bars. */
export const MemoPane: FC<MemoPaneProps> = ({ label, trail, toolbar, status, actions, phoneBar, scrollKey, children, ...bar }) => (
    <section aria-label={label} data-slot='memo-pane' className='flex min-w-0 flex-1 flex-col bg-background md:min-h-0'>
        <PageBar {...bar} titleTag='h2' isSticky isContentKept={trail !== undefined}>
            {trail}
        </PageBar>
        {toolbar}
        <VirtualScroll
            key={scrollKey}
            className='isolate flex flex-1 flex-col md:min-h-0'
            viewportClassName='relative flex flex-1 flex-col focus-visible:-outline-offset-1 max-md:overflow-visible md:min-h-0 print:overflow-visible'>
            <div className='flex min-w-0 shrink-0 grow flex-col'>{children}</div>
        </VirtualScroll>
        {phoneBar}
        <BottomBar
            status={status}
            actions={actions}
            className='max-md:sticky max-md:bottom-0 max-md:z-20 [[data-slot=body-keyboard-bar]+&]:max-md:hidden'
        />
    </section>
)
