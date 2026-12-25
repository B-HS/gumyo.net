import { useId, type FC } from 'react'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import {
    CAP_FOOTPRINT_RADIUS_PX,
    CAP_TOP_INSET_BOTTOM_PX,
    CAP_TOP_INSET_TOP_PX,
    CAP_TOP_INSET_X_PX,
    KEY_UNIT_PX,
} from '@features/keyboard-studio/keyboard/keycap-size.constant'
import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'
import { fitFontSize, wrapAndFit } from '@shared/keyboard-studio/lib/legend-fit'

const LABEL_PADDING_PX = 4
const LABEL_FONT_BASE_PX = 6
const LABEL_FONT_PER_SIZE_PX = 2
const FRONT_LABEL_SCALE = 0.8
const FRONT_LABEL_FIRST_SLOT = 9
const LINE_HEIGHT_RATIO = 1.05
const MAX_LEGEND_LINES = 3
const LABEL_MIN_FONT_PX = 7
const LINE_BREAK_PATTERN = /<br\s*\/?>/gi
const TAG_PATTERN = /<[^>]+>/g

type LabelColumn = 'left' | 'center' | 'right'
type LabelRow = 'top' | 'middle' | 'bottom' | 'front'
type SlotPlacement = { column: LabelColumn; row: LabelRow }

const SLOT_PLACEMENTS: SlotPlacement[] = [
    { column: 'left', row: 'top' },
    { column: 'center', row: 'top' },
    { column: 'right', row: 'top' },
    { column: 'left', row: 'middle' },
    { column: 'center', row: 'middle' },
    { column: 'right', row: 'middle' },
    { column: 'left', row: 'bottom' },
    { column: 'center', row: 'bottom' },
    { column: 'right', row: 'bottom' },
    { column: 'left', row: 'front' },
    { column: 'center', row: 'front' },
    { column: 'right', row: 'front' },
]

const TEXT_ANCHOR_BY_COLUMN = { left: 'start', center: 'middle', right: 'end' } as const satisfies Record<LabelColumn, string>
const DOMINANT_BASELINE_BY_ROW = { top: 'hanging', middle: 'central', bottom: 'text-after-edge', front: 'central' } as const satisfies Record<
    LabelRow,
    string
>

const toLabelLines = (raw: string) => decodeHtmlEntities(raw.replace(LINE_BREAK_PATTERN, '\n').replace(TAG_PATTERN, '')).split('\n')

const fitLines = (lines: string[], maxWidthPx: number, fontSizePx: number) =>
    lines.length > 1
        ? { lines, fontSizePx: fitFontSize({ lines, maxWidthPx, fontSizePx, minFontSizePx: LABEL_MIN_FONT_PX }) }
        : wrapAndFit({ text: lines[0], maxWidthPx, fontSizePx, maxLines: MAX_LEGEND_LINES, minFontSizePx: LABEL_MIN_FONT_PX })

const getFirstLineOffset = (row: LabelRow, lineCount: number, lineHeight: number) => {
    if (row === 'top') return 0
    if (row === 'bottom') return -(lineCount - 1) * lineHeight
    return -((lineCount - 1) / 2) * lineHeight
}

type KeyLegendsProps = {
    kleKey: KleKey
}

export const KeyLegends: FC<KeyLegendsProps> = ({ kleKey }) => {
    const clipId = useId()

    const footprintX = kleKey.x * KEY_UNIT_PX
    const footprintY = kleKey.y * KEY_UNIT_PX
    const footprintWidth = kleKey.width * KEY_UNIT_PX
    const footprintHeight = kleKey.height * KEY_UNIT_PX

    const topSurfaceX = footprintX + CAP_TOP_INSET_X_PX
    const topSurfaceY = footprintY + CAP_TOP_INSET_TOP_PX
    const topSurfaceWidth = footprintWidth - CAP_TOP_INSET_X_PX * 2
    const topSurfaceHeight = footprintHeight - CAP_TOP_INSET_TOP_PX - CAP_TOP_INSET_BOTTOM_PX

    const anchorXByColumn = {
        left: topSurfaceX + LABEL_PADDING_PX,
        center: topSurfaceX + topSurfaceWidth / 2,
        right: topSurfaceX + topSurfaceWidth - LABEL_PADDING_PX,
    } satisfies Record<LabelColumn, number>
    const anchorYByRow = {
        top: topSurfaceY + LABEL_PADDING_PX,
        middle: topSurfaceY + topSurfaceHeight / 2,
        bottom: topSurfaceY + topSurfaceHeight - LABEL_PADDING_PX,
        front: footprintY + footprintHeight - CAP_TOP_INSET_BOTTOM_PX / 2,
    } satisfies Record<LabelRow, number>

    const renderedLabels = SLOT_PLACEMENTS.map((placement, slot) => {
        const raw = kleKey.labels[slot]
        if (!raw) return null
        const lines = toLabelLines(raw)
        if (lines.every((line) => line.trim() === '')) return null
        const isFront = slot >= FRONT_LABEL_FIRST_SLOT
        const textSize = kleKey.textSize[slot] ?? kleKey.defaults.textSize
        const baseFontSize = (LABEL_FONT_BASE_PX + LABEL_FONT_PER_SIZE_PX * textSize) * (isFront ? FRONT_LABEL_SCALE : 1)
        const color = kleKey.textColor[slot] ?? kleKey.defaults.textColor
        const anchorX = anchorXByColumn[placement.column]
        const anchorY = anchorYByRow[placement.row]
        const availableWidth = topSurfaceWidth - LABEL_PADDING_PX * 2
        const { lines: displayLines, fontSizePx } = isFront ? { lines, fontSizePx: baseFontSize } : fitLines(lines, availableWidth, baseFontSize)
        const lineHeight = fontSizePx * LINE_HEIGHT_RATIO
        const firstLineOffset = getFirstLineOffset(placement.row, displayLines.length, lineHeight)

        return (
            <text
                key={slot}
                x={anchorX}
                y={anchorY}
                fontSize={fontSizePx}
                fontWeight={500}
                fill={color}
                textAnchor={TEXT_ANCHOR_BY_COLUMN[placement.column]}
                dominantBaseline={DOMINANT_BASELINE_BY_ROW[placement.row]}>
                {displayLines.map((line, lineIndex) => (
                    <tspan key={lineIndex} x={anchorX} dy={lineIndex === 0 ? firstLineOffset : lineHeight}>
                        {line}
                    </tspan>
                ))}
            </text>
        )
    })

    return (
        <g clipPath={`url(#${clipId})`} pointerEvents='none'>
            <clipPath id={clipId}>
                <rect x={footprintX} y={footprintY} width={footprintWidth} height={footprintHeight} rx={CAP_FOOTPRINT_RADIUS_PX} />
            </clipPath>
            {renderedLabels}
        </g>
    )
}
