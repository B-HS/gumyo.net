import type { FC } from 'react'

export type DimensionTextProps = { width: string; height: string; unit?: string }

export const DimensionText: FC<DimensionTextProps> = ({ width, height, unit }) => (
    <span data-slot='dimension-text' className='shrink-0 font-sans text-2xs whitespace-nowrap text-muted-foreground'>
        <span className='font-mono text-foreground tabular-nums'>{`${width} × ${height}`}</span>
        {unit ? ` ${unit}` : null}
    </span>
)
