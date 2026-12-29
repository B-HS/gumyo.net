import { MapPin as PinIcon } from 'lucide-react'
import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type MapPinProps = PropsWithChildren<{ x: number; y: number; isStrong?: boolean }>

/** Stands on a map with its foot at the place. */
export const MapPin: FC<MapPinProps> = ({ x, y, isStrong = false, children }) => (
    <div
        data-slot='map-pin'
        className={cn('absolute flex -translate-x-1/2 -translate-y-full flex-col items-center', isStrong && 'z-10')}
        style={{ left: x, top: y }}>
        {children ?? <PinIcon aria-hidden='true' className='size-6 fill-foreground stroke-background' />}
        {children === undefined ? null : <span aria-hidden='true' className='h-2 w-px bg-foreground' />}
    </div>
)
