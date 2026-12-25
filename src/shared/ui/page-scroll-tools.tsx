import type { FC } from 'react'
import { GoToTop } from '@sharpening/core/components/go-to-top'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'

export type PageScrollToolsProps = { goToTopLabel: string; hasGoToTop?: boolean; goToTopClassName?: string }

export const PageScrollTools: FC<PageScrollToolsProps> = ({ goToTopLabel, hasGoToTop = true, goToTopClassName }) => (
    <div data-slot='page-scroll-tools' className='print:hidden'>
        <VirtualScroll mode='window' />
        {hasGoToTop ? <GoToTop ariaLabel={goToTopLabel} className={goToTopClassName} /> : null}
    </div>
)
