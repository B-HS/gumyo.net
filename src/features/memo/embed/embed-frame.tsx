import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { EmbedSource } from '@entities/memo/body/embed-source'

type EmbedFrameProps = { source: EmbedSource; title: string; height: number | null; className?: string }

export const EMBED_HEIGHTS = { min: 80, max: 1200 } as const

/** What the page may do. It can neither move the memo elsewhere nor ask for the camera. */
const SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-presentation'
const ALLOWED = 'fullscreen; picture-in-picture; encrypted-media'

const readHeight = (height: number) => Math.min(EMBED_HEIGHTS.max, Math.max(EMBED_HEIGHTS.min, height))

/** A page of another site inside a memo. The browser asks for it only once it is near the screen. */
export const EmbedFrame: FC<EmbedFrameProps> = ({ source, title, height, className }) => {
    const shownHeight = height ?? source.height

    return (
        <iframe
            src={source.src}
            title={title}
            loading='lazy'
            sandbox={SANDBOX}
            allow={ALLOWED}
            allowFullScreen
            referrerPolicy='strict-origin-when-cross-origin'
            className={cn('block w-full border-0 bg-muted/40 print:hidden', shownHeight === null && 'aspect-video', className)}
            style={shownHeight === null ? undefined : { height: readHeight(shownHeight) }}
        />
    )
}
