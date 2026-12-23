import type { FC } from 'react'
import { getNumberRange } from '@lib/number-range'
import { cn } from '@lib/utils'

type NumberMarkerProps = { number: number }

export const NumberMarker: FC<NumberMarkerProps> = ({ number }) => (
    <span aria-hidden className={cn('size-2 shrink-0 rounded-xs', getNumberRange(number).markerClassName)} />
)
