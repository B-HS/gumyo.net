'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useForm } from 'react-hook-form'
import type { z } from 'zod'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Textarea } from '@sharpening/core/components/textarea'
import { Typography } from '@sharpening/core/components/typography'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import {
    LAMPS,
    MAX_MEMO_LENGTH,
    NO_PLAY_LAMP,
    RecordInputSchema,
    SCORE_GRADES,
    type Record as ChartRecord,
    type RecordInput,
} from '@entities/iidx-rank/checker/checker.dto'
import { CHART_MEMO_TEXTAREA_ROWS, type CheckerMode } from '@shared/iidx-rank/constants/checker'
import { formatChartTitle } from '@shared/iidx-rank/lib/chart-title'
import { CountText } from '@shared/ui/count-text'
import { DialogForm } from '@shared/ui/dialog-form'
import { FactTiles } from '@shared/ui/fact-tiles'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

export type ChartDetailsProps = {
    chart: Chart
    record: ChartRecord | undefined
    mode: CheckerMode
    isAuthenticated: boolean
    isSaving: boolean
    isSaveDisabled: boolean
    onOpenChange: (isOpen: boolean) => void
    onSave: (input: RecordInput) => void
    onRequestSignIn: () => void
}

const ChartDetailsFormSchema = RecordInputSchema.omit({ chartId: true }).required()

type ChartDetailsFormValues = z.infer<typeof ChartDetailsFormSchema>

const NO_SCORE_GRADE = 'none'
const SCORE_GRADE_ID = 'chart-score-grade'
const LAMP_ID = 'chart-record-lamp'
const MEMO_ID = 'chart-record-memo'

/**
 * Dialog that shows a chart and edits its record. It closes without asking even when something changed.
 * Give it a `key` of the viewer and the chart, because the fields start from the record only once.
 */
export const ChartDetails: FC<ChartDetailsProps> = ({
    chart,
    record,
    mode,
    isAuthenticated,
    isSaving,
    isSaveDisabled,
    onOpenChange,
    onSave,
    onRequestSignIn,
}) => {
    const t = useTranslations()
    const { control, handleSubmit } = useForm<ChartDetailsFormValues>({
        resolver: zodResolver(ChartDetailsFormSchema),
        defaultValues: { lamp: record?.lamp ?? NO_PLAY_LAMP, scoreGrade: record?.scoreGrade ?? null, memo: record?.memo ?? '' },
    })

    const rank = mode === 'normal' ? chart.normalRank : chart.hardRank
    const isPersonal = mode === 'normal' ? chart.normalPersonal : chart.hardPersonal
    const isEamusementRecord = record?.source === 'eamusement'
    const scoreFacts = [
        { id: 'ex-score', label: t('checker.detailExScore'), score: record?.exScore ?? null },
        { id: 'miss-count', label: t('checker.detailMissCount'), score: record?.missCount ?? null },
    ].flatMap(({ id, label, score }) => (score === null ? [] : [{ id, label, value: <CountText value={score} /> }]))

    const handleValidSubmit = (values: ChartDetailsFormValues) => onSave({ chartId: chart.id, ...values })

    const fields = (
        <VirtualScroll className='flex min-h-0 flex-col' viewportClassName='relative min-h-0'>
            <div className='grid gap-4 p-4'>
                <Controller
                    control={control}
                    name='scoreGrade'
                    render={({ field: { value, onChange, ...field } }) => (
                        <FormField label={t('checker.detailScoreGrade')} htmlFor={SCORE_GRADE_ID}>
                            <OptionSelect
                                {...field}
                                id={SCORE_GRADE_ID}
                                options={[
                                    { value: NO_SCORE_GRADE, label: t('checker.noScoreGrade') },
                                    ...SCORE_GRADES.map((grade) => ({ value: grade, label: grade })),
                                ]}
                                value={value ?? NO_SCORE_GRADE}
                                onValueChange={(grade) => onChange(grade === NO_SCORE_GRADE ? null : grade)}
                            />
                        </FormField>
                    )}
                />
                <Controller
                    control={control}
                    name='lamp'
                    render={({ field: { onChange, ...field } }) => (
                        <FormField label={t('checker.detailLamp')} htmlFor={LAMP_ID}>
                            <OptionSelect
                                {...field}
                                id={LAMP_ID}
                                options={LAMPS.map((lamp) => ({ value: lamp, label: t(`lamp.${lamp}`) }))}
                                onValueChange={onChange}
                            />
                        </FormField>
                    )}
                />
                {scoreFacts.length > 0 || isEamusementRecord ? (
                    <div className='grid gap-2'>
                        {isEamusementRecord ? (
                            <Badge variant='secondary' className='w-fit'>
                                {t('checker.detailSourceEamusement')}
                            </Badge>
                        ) : null}
                        {scoreFacts.length > 0 ? (
                            <FactTiles items={scoreFacts} className={scoreFacts.length > 1 ? 'grid-cols-2 border' : 'border'} />
                        ) : null}
                        <Typography variant='muted'>{t('checker.detailEamusementHint')}</Typography>
                    </div>
                ) : null}
                <Controller
                    control={control}
                    name='memo'
                    render={({ field }) => (
                        <FormField label={t('checker.detailMemo')} htmlFor={MEMO_ID} hint={t('checker.detailMemoHint')}>
                            <Textarea
                                {...field}
                                id={MEMO_ID}
                                aria-describedby={`${MEMO_ID}-hint`}
                                maxLength={MAX_MEMO_LENGTH}
                                placeholder={t('checker.detailMemoPlaceholder')}
                                rows={CHART_MEMO_TEXTAREA_ROWS}
                                className='field-sizing-content max-h-80 resize-none'
                            />
                        </FormField>
                    )}
                />
            </div>
        </VirtualScroll>
    )

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='chart-details'>
                <DialogHeader>
                    <DialogTitle className='leading-snug wrap-anywhere'>{formatChartTitle(chart.title, chart.difficulty)}</DialogTitle>
                    <DialogDescription>
                        {t(`difficulty.${chart.difficulty}`)} · {chart.version}
                    </DialogDescription>
                </DialogHeader>
                <div className='flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5'>
                    <Badge variant='outline'>{mode === 'normal' ? t('checker.normalMode') : t('checker.hardMode')}</Badge>
                    {rank ? (
                        <Badge variant='outline'>{t(`rank.${rank}`)}</Badge>
                    ) : (
                        <span className='text-xs text-muted-foreground'>{t('checker.noRank')}</span>
                    )}
                    {isPersonal ? <Badge variant='secondary'>{t('checker.personalBadge')}</Badge> : null}
                </div>
                {isAuthenticated ? (
                    <DialogForm
                        submitLabel={t('checker.detailSave')}
                        cancelLabel={t('ui.cancel')}
                        busyLabel={t('common.saving')}
                        canSubmit={!isSaveDisabled}
                        isPending={isSaving}
                        onSubmit={() => void handleSubmit(handleValidSubmit)()}>
                        {fields}
                    </DialogForm>
                ) : (
                    <>
                        {fields}
                        <DialogFooter className='flex-col sm:justify-between'>
                            <Typography variant='muted'>{t('checker.recordRequiresSignIn')}</Typography>
                            <Button size='sm' onClick={onRequestSignIn}>
                                {t('navigation.signIn')}
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}
