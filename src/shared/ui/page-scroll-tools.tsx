import type { FC } from 'react'
import { GoToTop } from '@sharpening/core/components/go-to-top'
import { PageScrollbar } from '@shared/ui/page-scrollbar.client'

export type PageScrollToolsProps = { goToTopLabel: string; hasGoToTop?: boolean }

export const PageScrollTools: FC<PageScrollToolsProps> = ({ goToTopLabel, hasGoToTop = true }) => (
    <div data-slot='page-scroll-tools' className='print:hidden'>
        <PageScrollbar />
        {hasGoToTop ? <GoToTop ariaLabel={goToTopLabel} /> : null}
    </div>
)
