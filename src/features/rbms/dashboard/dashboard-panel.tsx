import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { Section, type SectionProps } from '@shared/ui/section'

export type DashboardPanelProps = SectionProps

/** Cell of the home grid, which draws the lines between the cells. Its content has no padding of its own. */
export const DashboardPanel: FC<DashboardPanelProps> = ({ className, ...props }) => (
    <Section {...props} className={cn('min-h-0 overflow-hidden border-b-0', className)} />
)
