import type { FC } from 'react'
import { getColumnLineColor, getRowLineColor } from '@features/keyboard-studio/wiring-drawing/wiring-line-color'

export type WiringLegendProps = { rowCount: number; columnCount: number }

export const WiringLegend: FC<WiringLegendProps> = ({ rowCount, columnCount }) => (
    <ul data-slot='wiring-legend' className='flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border p-3.5 text-2xs text-muted-foreground'>
        <li className='flex items-center gap-2'>
            <span aria-hidden='true' className='h-0.5 w-6' style={{ backgroundColor: getRowLineColor(0, 1) }} />
            {`Rows (R0–R${rowCount - 1})`}
        </li>
        <li className='flex items-center gap-2'>
            <span aria-hidden='true' className='h-0.5 w-6' style={{ backgroundColor: getColumnLineColor(0, 1) }} />
            {`Columns (C0–C${columnCount - 1})`}
        </li>
        <li className='flex items-center gap-2'>
            <svg viewBox='0 0 12 12' className='size-3' aria-hidden='true'>
                <circle cx='6' cy='6' r='5.5' fill='none' className='stroke-primary' />
            </svg>
            Rotary encoder
        </li>
    </ul>
)
