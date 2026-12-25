import { ImageOff } from 'lucide-react'
import type { FC } from 'react'

export type RenderFailureProps = { label: string }

export const RenderFailure: FC<RenderFailureProps> = ({ label }) => (
    <div
        data-slot='render-failure'
        className='flex size-full flex-col items-center justify-center gap-1.5 bg-muted/40 p-3 text-center text-2xs text-muted-foreground'>
        <ImageOff aria-hidden='true' className='size-4 shrink-0' />
        <p className='leading-4'>{`${label} is unavailable.`}</p>
    </div>
)
