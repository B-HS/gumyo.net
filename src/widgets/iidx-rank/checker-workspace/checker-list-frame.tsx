import type { FC, PropsWithChildren, Ref } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'

type CheckerListFrameProps = PropsWithChildren<{ contentRef?: Ref<HTMLDivElement> }>

/** Scroll area below the title bar of the table. Below 768px the document scrolls instead. */
export const CheckerListFrame: FC<CheckerListFrameProps> = ({ contentRef, children }) => (
    <VirtualScroll
        className='flex flex-1 flex-col md:min-h-0'
        viewportClassName='relative flex flex-1 scroll-pt-(--checker-rank-header-height) flex-col focus-visible:-outline-offset-1 max-md:overflow-visible md:min-h-0 print:overflow-visible'>
        <div ref={contentRef} tabIndex={-1} className='flex shrink-0 grow flex-col pb-(--checker-list-bottom-padding) outline-none'>
            {children}
        </div>
    </VirtualScroll>
)
