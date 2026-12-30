'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { getChart } from '@entities/memo/database/chart'
import { type ChartLine, type ChartType, type MemoChart, type MemoView, OPTION_COLORS, VIEW_HEIGHTS } from '@entities/memo/database/database.schema'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { SwatchSelect } from '@shared/ui/swatch-select'
import { SwitchField } from '@shared/ui/switch-field'

type ChartStyleDialogProps = { view: MemoView; onOpenChange: (isOpen: boolean) => void }

type DraftLine = { id: string; value: string; label: string; color: ChartLine['color'] }

type Flag = 'isCumulative' | 'isSmooth' | 'isFilled' | 'hidesZero' | 'hasLegend' | 'hasLabels' | 'hasGrid'

const MAX_LINES = 10
const LABEL_MAX_LENGTH = 100
const CAPTION_MAX_LENGTH = 500
const DEFAULT_COLOR = 'default'
const DEFAULT_COLOR_CLASS = 'bg-chart-1'
const PLAIN_LINE_CLASS = 'bg-muted-foreground'

const FLAGS_OF_TYPE = {
    column: ['hasLegend', 'hasLabels', 'hasGrid', 'hidesZero', 'isCumulative'],
    bar: ['hasLegend', 'hasGrid', 'hidesZero', 'isCumulative'],
    line: ['hasLegend', 'hasGrid', 'isSmooth', 'isFilled', 'hidesZero', 'isCumulative'],
    donut: [],
    number: [],
} as const satisfies Record<ChartType, readonly Flag[]>

const readNumber = (text: string) => (text.trim() === '' || !Number.isFinite(Number(text)) ? null : Number(text))

const ChartStyleForm: FC<ChartStyleDialogProps & { firstRef: RefObject<HTMLSelectElement | null> }> = ({ view, firstRef, onOpenChange }) => {
    const saved = getChart(view)
    const [draft, setDraft] = useState<MemoChart>(saved)
    const [bounds, setBounds] = useState({ min: `${saved.min ?? ''}`, max: `${saved.max ?? ''}` })
    const [lines, setLines] = useState<readonly DraftLine[]>(() =>
        saved.lines.map(({ value, label, color }) => ({ id: crypto.randomUUID(), value: `${value}`, label, color })),
    )

    const id = useId()
    const t = useTranslations('memo')
    const { changeViewConfig } = useStructureCommands()

    const change = (changes: Partial<MemoChart>) => setDraft({ ...draft, ...changes })
    const changeLine = (lineId: string, changes: Partial<DraftLine>) =>
        setLines(lines.map((line) => (line.id === lineId ? { ...line, ...changes } : line)))

    const [min, max] = [readNumber(bounds.min), readNumber(bounds.max)]
    const isUpsideDown = min !== null && max !== null && min >= max
    const hasAxis = draft.type === 'column' || draft.type === 'bar' || draft.type === 'line'
    const colors = OPTION_COLORS.map((color) => ({
        value: color,
        label: t(`database.color.${color}`),
        swatch: { className: OPTION_COLOR_CLASS[color] },
    }))
    const findColor = (value: string) => OPTION_COLORS.find((color) => color === value) ?? null

    /** A line without a number stands nowhere, so it is left out. */
    const handleSubmit = () => {
        const drawn = lines.flatMap(({ value, label, color }) => {
            const number = readNumber(value)
            return number === null ? [] : [{ value: number, label: label.trim(), color }]
        })
        changeViewConfig(view, { chart: { ...draft, min, max, lines: drawn } })
        onOpenChange(false)
    }

    return (
        <DialogForm submitLabel={t('smartFolderSubmit')} cancelLabel={t('cancel')} canSubmit={!isUpsideDown} onSubmit={handleSubmit}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                {draft.type === 'number' ? null : (
                    <FormField label={t('chart.height')} htmlFor={`${id}-height`}>
                        <OptionSelect
                            ref={firstRef}
                            id={`${id}-height`}
                            options={VIEW_HEIGHTS.map((height) => ({ value: height, label: t(`database.cardSizeOption.${height}`) }))}
                            value={draft.height}
                            onValueChange={(height) => change({ height })}
                        />
                    </FormField>
                )}
                {hasAxis ? (
                    <FormField label={t('chart.color')} htmlFor={`${id}-color`} hint={t('chart.colorHint')}>
                        <SwatchSelect
                            id={`${id}-color`}
                            aria-describedby={`${id}-color-hint`}
                            options={[
                                { value: DEFAULT_COLOR, label: t('chart.colorDefault'), swatch: { className: DEFAULT_COLOR_CLASS } },
                                ...colors,
                            ]}
                            value={draft.color ?? DEFAULT_COLOR}
                            onValueChange={(color) => change({ color: findColor(color) })}
                        />
                    </FormField>
                ) : null}
                {FLAGS_OF_TYPE[draft.type].map((flag) => (
                    <SwitchField
                        key={flag}
                        id={`${id}-${flag}`}
                        label={t(`chart.flag.${flag}`)}
                        checked={draft[flag]}
                        onCheckedChange={(isOn) => change({ [flag]: isOn })}
                    />
                ))}
                {hasAxis ? (
                    <>
                        <div className='grid grid-cols-2 gap-3'>
                            <FormField label={t('chart.min')} htmlFor={`${id}-min`} error={isUpsideDown ? t('chart.boundsWrong') : undefined}>
                                <Input
                                    id={`${id}-min`}
                                    type='number'
                                    step='any'
                                    placeholder={t('chart.auto')}
                                    value={bounds.min}
                                    aria-invalid={isUpsideDown}
                                    onChange={({ target }) => setBounds({ ...bounds, min: target.value })}
                                    className='font-mono tabular-nums'
                                />
                            </FormField>
                            <FormField label={t('chart.max')} htmlFor={`${id}-max`}>
                                <Input
                                    id={`${id}-max`}
                                    type='number'
                                    step='any'
                                    placeholder={t('chart.auto')}
                                    value={bounds.max}
                                    onChange={({ target }) => setBounds({ ...bounds, max: target.value })}
                                    className='font-mono tabular-nums'
                                />
                            </FormField>
                        </div>
                        <FormField label={t('chart.groupLabel')} htmlFor={`${id}-group`}>
                            <Input
                                id={`${id}-group`}
                                maxLength={LABEL_MAX_LENGTH}
                                value={draft.groupLabel}
                                onChange={({ target }) => change({ groupLabel: target.value })}
                            />
                        </FormField>
                    </>
                ) : null}
                {draft.type === 'donut' ? null : (
                    <FormField label={t(draft.type === 'number' ? 'chart.numberLabel' : 'chart.valueLabel')} htmlFor={`${id}-value`}>
                        <Input
                            id={`${id}-value`}
                            maxLength={LABEL_MAX_LENGTH}
                            value={draft.valueLabel}
                            onChange={({ target }) => change({ valueLabel: target.value })}
                        />
                    </FormField>
                )}
                <FormField label={t('chart.caption')} htmlFor={`${id}-caption`}>
                    <Input
                        id={`${id}-caption`}
                        maxLength={CAPTION_MAX_LENGTH}
                        value={draft.caption}
                        onChange={({ target }) => change({ caption: target.value })}
                    />
                </FormField>
                {hasAxis ? (
                    <section aria-label={t('chart.lines')} className='flex flex-col gap-2 border-t border-border pt-4'>
                        <h3 className='text-xs leading-4 font-medium'>{t('chart.lines')}</h3>
                        {lines.map((line, index) => (
                            <div
                                key={line.id}
                                role='group'
                                aria-label={t('chart.lineName', { position: index + 1 })}
                                className='flex items-center gap-1.5'>
                                <Input
                                    type='number'
                                    step='any'
                                    aria-label={t('chart.lineValue')}
                                    placeholder='0'
                                    value={line.value}
                                    onChange={({ target }) => changeLine(line.id, { value: target.value })}
                                    className='w-24 shrink-0 font-mono tabular-nums'
                                />
                                <Input
                                    aria-label={t('chart.lineLabel')}
                                    placeholder={t('chart.lineLabel')}
                                    maxLength={LABEL_MAX_LENGTH}
                                    value={line.label}
                                    onChange={({ target }) => changeLine(line.id, { label: target.value })}
                                    className='min-w-0 flex-1'
                                />
                                <SwatchSelect
                                    aria-label={t('chart.lineColor')}
                                    options={[
                                        { value: DEFAULT_COLOR, label: t('chart.colorDefault'), swatch: { className: PLAIN_LINE_CLASS } },
                                        ...colors,
                                    ]}
                                    value={line.color ?? DEFAULT_COLOR}
                                    onValueChange={(color) => changeLine(line.id, { color: findColor(color) })}
                                    className='w-28 shrink-0'
                                />
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-sm'
                                    aria-label={t('chart.lineRemove', { position: index + 1 })}
                                    onClick={() => setLines(lines.filter((other) => other.id !== line.id))}>
                                    <Trash2 aria-hidden='true' />
                                </Button>
                            </div>
                        ))}
                        {lines.length < MAX_LINES ? (
                            <Button
                                type='button'
                                variant='ghost'
                                size='sm'
                                onClick={() => setLines([...lines, { id: crypto.randomUUID(), value: '', label: '', color: null }])}
                                className='self-start'>
                                <Plus aria-hidden='true' />
                                {t('chart.lineAdd')}
                            </Button>
                        ) : null}
                    </section>
                ) : null}
            </ScrollFrame>
        </DialogForm>
    )
}

/** How a chart looks: its color, its axis, what is written on it and the lines that it is measured by. */
export const ChartStyleDialog: FC<ChartStyleDialogProps> = (props) => {
    const firstRef = useRef<HTMLSelectElement>(null)
    const t = useTranslations('memo.chart')

    return (
        <SubmitDialog
            slot='chart-style-dialog'
            open
            title={t('style')}
            description={t('styleDescription')}
            initialFocusRef={firstRef}
            onOpenChange={props.onOpenChange}>
            {() => <ChartStyleForm {...props} firstRef={firstRef} />}
        </SubmitDialog>
    )
}
