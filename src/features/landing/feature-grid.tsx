import type { FC } from 'react'
import { FeatureCell, type FeatureCellProps } from '@features/landing/feature-cell'
import { LineGrid } from '@shared/ui/line-grid'

export type FeatureGridProps = { items: readonly (FeatureCellProps & { id: string })[]; className: string }

export const FeatureGrid: FC<FeatureGridProps> = ({ items, className }) => (
    <LineGrid className={className}>
        {items.map(({ id, ...cell }) => (
            <li key={id} className='min-w-0 bg-card p-4'>
                <FeatureCell {...cell} />
            </li>
        ))}
    </LineGrid>
)
