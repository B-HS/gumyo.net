import type { CSSProperties, FC, PropsWithChildren } from 'react'
import type { MemoPageStyle } from '@entities/memo/page/page.schema'

type ScaleStyle = CSSProperties & { '--memo-scale'?: number }
type PaperFrameProps = PropsWithChildren<{ style: MemoPageStyle | null; scale: number; theme?: 'light' | 'dark' }>

/** What a memo is written on: its font, how large its text is, the lines behind it and whether it is light or dark. */
export const PaperFrame: FC<PaperFrameProps> = ({ style, scale, theme, children }) => {
    const scaleStyle: ScaleStyle | undefined = scale === 1 ? undefined : { '--memo-scale': scale }
    const font = style?.font ?? 'default'
    const paper = style?.paper ?? 'none'

    return (
        <div
            data-slot='page-paper'
            data-page-font={font === 'default' ? undefined : font}
            data-paper={paper === 'none' ? undefined : paper}
            data-scaled={scale === 1 ? undefined : ''}
            style={scaleStyle}
            className='memo-paper @container relative flex min-w-0 flex-1 flex-col bg-background text-foreground'
            {...(theme === undefined ? {} : { 'data-theme': theme, 'data-palette': 'neutral' })}>
            {children}
        </div>
    )
}
