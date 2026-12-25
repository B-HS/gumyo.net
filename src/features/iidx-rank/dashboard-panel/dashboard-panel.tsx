import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { Section, type SectionProps } from '@shared/ui/section'

export type DashboardPanelProps = SectionProps

/** Cell of the home grid, which draws the lines between the cells. Pass `p-0` as `contentClassName` for lists and cells with their own padding. */
export const DashboardPanel: FC<DashboardPanelProps> = ({ className, contentClassName, ...sectionProps }) => (
    <Section {...sectionProps} className={cn('min-h-0 overflow-hidden border-b-0', className)} contentClassName={cn('p-3.5', contentClassName)} />
)
