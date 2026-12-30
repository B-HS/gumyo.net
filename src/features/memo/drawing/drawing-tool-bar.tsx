'use client'

import {
    Circle,
    Copy,
    Eraser,
    Feather,
    Group,
    Highlighter,
    Lasso,
    type LucideIcon,
    Minus,
    MoveUpRight,
    MoveVertical,
    Paintbrush,
    Pen,
    PenLine,
    Pencil,
    Scissors,
    Shapes,
    Square,
    Trash2,
    Type,
    Ungroup,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { RadioGroup } from '@sharpening/core/components/radio-group'
import {
    DRAWING_COLORS,
    DRAWING_PENS,
    DRAWING_SHAPES,
    DRAWING_SIZES,
    type DrawingColor,
    type DrawingPen,
    type DrawingShape,
} from '@features/memo/drawing/drawing'
import { DRAWING_ERASERS, DRAWING_MODES, type DrawingEraser, type DrawingMode, type DrawingTool } from '@features/memo/drawing/drawing-tool'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwatchRadioItem } from '@shared/ui/swatch-radio-item'

type DrawingToolBarProps = {
    tool: DrawingTool
    /** A picture has no lines between which there could be more space. */
    canMakeSpace: boolean
    isInk: boolean
    /** What is chosen on the paper, if anything. */
    chosen: { count: number; isGroup: boolean } | null
    /** Buttons after the ways to draw. */
    children: ReactNode
    onChange: (tool: DrawingTool) => void
    onColor: (color: DrawingColor) => void
    onGroup: () => void
    onDuplicate: () => void
    onRemove: () => void
}

const MODE_ICONS: Record<DrawingMode, LucideIcon> = { select: Lasso, pen: Pencil, eraser: Eraser, shape: Shapes, text: Type, space: MoveVertical }
const PEN_ICONS: Record<DrawingPen, LucideIcon> = {
    pen: Pen,
    fountain: Feather,
    monoline: PenLine,
    pencil: Pencil,
    crayon: Paintbrush,
    marker: Highlighter,
}
const ERASER_ICONS: Record<DrawingEraser, LucideIcon> = { whole: Eraser, part: Scissors }
const SHAPE_ICONS: Record<DrawingShape, LucideIcon> = { line: Minus, arrow: MoveUpRight, rectangle: Square, ellipse: Circle }
const COLORS = Object.keys(DRAWING_COLORS).filter((name): name is DrawingColor => name in DRAWING_COLORS)

/** The ways to draw, and below them what belongs to the chosen one. */
export const DrawingToolBar: FC<DrawingToolBarProps> = ({
    tool,
    canMakeSpace,
    isInk,
    chosen,
    children,
    onChange,
    onColor,
    onGroup,
    onDuplicate,
    onRemove,
}) => {
    const t = useTranslations('memo')

    const { mode } = tool
    const hasInk = mode === 'pen' || mode === 'shape' || mode === 'text'

    const listOptions = <T extends string>(values: readonly T[], icons: Record<T, LucideIcon>, getName: (value: T) => string) =>
        values.map((value) => {
            const Icon: LucideIcon = icons[value]
            return { value, label: <Icon aria-hidden='true' className='size-3.5' />, ariaLabel: getName(value) }
        })

    const renderKinds = () => {
        if (mode === 'pen')
            return (
                <SegmentedControl
                    aria-label={t('drawingPen')}
                    variant='flush'
                    options={listOptions(DRAWING_PENS, PEN_ICONS, (value) => t(`drawingPens.${value}`))}
                    value={tool.pen}
                    onChange={(pen) => onChange({ ...tool, pen })}
                    className='border-s-0'
                />
            )
        if (mode === 'eraser')
            return (
                <SegmentedControl
                    aria-label={t('drawingEraser')}
                    variant='flush'
                    options={DRAWING_ERASERS.map((value) => {
                        const Icon = ERASER_ICONS[value]
                        return {
                            value,
                            label: (
                                <>
                                    <Icon aria-hidden='true' className='size-3.5' />
                                    {t(`drawingErasers.${value}`)}
                                </>
                            ),
                        }
                    })}
                    value={tool.eraser}
                    onChange={(eraser) => onChange({ ...tool, eraser })}
                    className='border-s-0'
                />
            )
        if (mode === 'shape')
            return (
                <SegmentedControl
                    aria-label={t('drawingShape')}
                    variant='flush'
                    options={listOptions(DRAWING_SHAPES, SHAPE_ICONS, (value) => t(`drawingShapes.${value}`))}
                    value={tool.shape}
                    onChange={(shape) => onChange({ ...tool, shape })}
                    className='border-s-0'
                />
            )
        return null
    }

    const renderColors = (value: DrawingColor | '', onPick: (color: DrawingColor) => void) => (
        <RadioGroup
            aria-label={t('drawingColor')}
            value={value}
            onValueChange={(next) => {
                const color = COLORS.find((name) => name === next)
                if (color !== undefined) onPick(color)
            }}
            className='flex shrink-0 items-center gap-2 px-3'>
            {COLORS.map((name) => (
                <SwatchRadioItem
                    key={name}
                    value={name}
                    label={t(`drawingColors.${name}`)}
                    style={{ backgroundColor: DRAWING_COLORS[name] }}
                    className={isInk ? 'memo-drawing-ink' : 'border-border'}
                />
            ))}
        </RadioGroup>
    )

    const renderNote = (note: string) => <p className='self-center px-3 text-2xs leading-normal whitespace-nowrap text-muted-foreground'>{note}</p>

    return (
        <>
            <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-muted/30'>
                <BarStrip className='flex-1 items-stretch'>
                    <SegmentedControl
                        aria-label={t('drawingTool')}
                        variant='flush'
                        options={listOptions(
                            DRAWING_MODES.filter((value) => canMakeSpace || value !== 'space'),
                            MODE_ICONS,
                            (value) => t(`drawingTools.${value}`),
                        )}
                        value={mode}
                        onChange={(next) => onChange({ ...tool, mode: next })}
                        className='border-s-0'
                    />
                </BarStrip>
                {children}
            </div>
            <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-muted/30'>
                <BarStrip className='flex-1 items-stretch'>
                    {renderKinds()}
                    {hasInk ? (
                        <>
                            <SegmentedControl
                                aria-label={t('drawingSize')}
                                variant='flush'
                                options={DRAWING_SIZES.map((value) => ({
                                    value: String(value),
                                    label: <span aria-hidden='true' style={{ height: `${value}px` }} className='w-4 bg-current' />,
                                    ariaLabel: t('drawingSizeOption', { size: value }),
                                }))}
                                value={String(tool.size)}
                                onChange={(size) => onChange({ ...tool, size: Number(size) })}
                                className={mode === 'text' ? 'border-s-0' : undefined}
                            />
                            {renderColors(tool.color, (color) => onChange({ ...tool, color }))}
                        </>
                    ) : null}
                    {mode === 'space' ? renderNote(t('drawingSpaceHint')) : null}
                    {mode === 'select' && chosen === null ? renderNote(t('drawingSelectHint')) : null}
                    {mode === 'select' && chosen !== null ? (
                        <>
                            {renderNote(t('drawingChosen', { count: chosen.count }))}
                            {renderColors('', onColor)}
                        </>
                    ) : null}
                </BarStrip>
                {mode === 'select' && chosen !== null ? (
                    <>
                        <BarIconButton
                            isWide
                            label={t(chosen.isGroup ? 'drawingUngroup' : 'drawingGroup')}
                            disabled={chosen.count < 2}
                            onClick={onGroup}>
                            {chosen.isGroup ? <Ungroup aria-hidden='true' /> : <Group aria-hidden='true' />}
                        </BarIconButton>
                        <BarIconButton isWide label={t('drawingDuplicate')} onClick={onDuplicate}>
                            <Copy aria-hidden='true' />
                        </BarIconButton>
                        <BarIconButton isWide label={t('drawingRemove')} onClick={onRemove}>
                            <Trash2 aria-hidden='true' />
                        </BarIconButton>
                    </>
                ) : null}
            </div>
        </>
    )
}
