'use client'
import { type FC, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Label } from '@sharpening/core/components/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { Textarea } from '@sharpening/core/components/textarea'
import { type Record as ChartRecord, LAMPS, SCORE_GRADES, MAX_MEMO_LENGTH, type RecordInput } from '@entities/checker/checker.dto'
import { type Chart } from '@entities/catalog/catalog.dto'
import { CHART_MEMO_TEXTAREA_ROWS } from '@shared/constants/checker'
import { formatChartTitle } from '@shared/lib/chart-title'
import { LocalizedDialogContent } from '@shared/ui/localized-dialog-content'
type Props = {
    chart: Chart
    record: ChartRecord | undefined
    mode: 'normal' | 'hard'
    isAuthenticated: boolean
    isSaving: boolean
    isSaveDisabled: boolean
    onOpenChange: (isOpen: boolean) => void
    onSave: (input: RecordInput) => void
    onRequestSignIn: () => void
}
export const ChartDetails: FC<Props> = ({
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
    const locale = useLocale()
    const [lamp, setLamp] = useState<ChartRecord['lamp']>(record?.lamp ?? 'NO_PLAY')
    const [scoreGrade, setScoreGrade] = useState<ChartRecord['scoreGrade']>(record?.scoreGrade ?? null)
    const [memo, setMemo] = useState(record?.memo ?? '')
    const rank = mode === 'normal' ? chart.normalRank : chart.hardRank
    const isPersonal = mode === 'normal' ? chart.normalPersonal : chart.hardPersonal
    const exScore = record?.exScore ?? null
    const missCount = record?.missCount ?? null
    const isEamusementSource = record?.source === 'eamusement'
    const handleSave = () => onSave({ chartId: chart.id, lamp, memo, scoreGrade })
    return (
        <Dialog open={Boolean(chart)} onOpenChange={onOpenChange}>
            <LocalizedDialogContent>
                <DialogHeader>
                    <DialogTitle className='leading-snug break-words'>{formatChartTitle(chart.title, chart.difficulty)}</DialogTitle>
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
                    {isPersonal && <Badge variant='secondary'>{t('checker.personalBadge')}</Badge>}
                </div>

                <div className='grid min-h-0 gap-4 overflow-y-auto p-4'>
                    <div className='grid gap-1.5'>
                        <Label htmlFor='chart-score-grade'>{t('checker.detailScoreGrade')}</Label>
                        <Select
                            value={scoreGrade ?? 'none'}
                            onValueChange={(value) => {
                                if (value === 'none') {
                                    setScoreGrade(null)
                                    return
                                }
                                const grade = SCORE_GRADES.find((item) => item === value)
                                if (grade) setScoreGrade(grade)
                            }}>
                            <SelectTrigger id='chart-score-grade' className='w-full'>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value='none'>{t('checker.noScoreGrade')}</SelectItem>
                                {SCORE_GRADES.map((grade) => (
                                    <SelectItem key={grade} value={grade}>
                                        {grade}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='grid gap-1.5'>
                        <Label htmlFor='chart-record-lamp'>{t('checker.detailLamp')}</Label>
                        <Select
                            value={lamp}
                            onValueChange={(value) => {
                                const nextLamp = LAMPS.find((item) => item === value)
                                if (nextLamp) {
                                    setLamp(nextLamp)
                                }
                            }}>
                            <SelectTrigger id='chart-record-lamp' className='w-full'>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {LAMPS.map((item) => (
                                    <SelectItem key={item} value={item}>
                                        {t(`lamp.${item}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    {(exScore !== null || missCount !== null || isEamusementSource) && (
                        <div className='grid gap-2 border border-border p-2'>
                            {isEamusementSource && (
                                <Badge variant='secondary' className='w-fit'>
                                    {t('checker.detailSourceEamusement')}
                                </Badge>
                            )}
                            <dl className='grid grid-cols-2 gap-2 text-xs'>
                                {exScore !== null && (
                                    <div className='grid gap-0.5'>
                                        <dt className='text-muted-foreground'>{t('checker.detailExScore')}</dt>
                                        <dd className='text-sm font-semibold tabular-nums'>{exScore.toLocaleString(locale)}</dd>
                                    </div>
                                )}
                                {missCount !== null && (
                                    <div className='grid gap-0.5'>
                                        <dt className='text-muted-foreground'>{t('checker.detailMissCount')}</dt>
                                        <dd className='text-sm font-semibold tabular-nums'>{missCount.toLocaleString(locale)}</dd>
                                    </div>
                                )}
                            </dl>
                            <p className='text-xs text-muted-foreground'>{t('checker.detailEamusementHint')}</p>
                        </div>
                    )}
                    <div className='grid gap-1.5'>
                        <Label htmlFor='chart-record-memo'>{t('checker.detailMemo')}</Label>
                        <Textarea
                            id='chart-record-memo'
                            value={memo}
                            onChange={(event) => setMemo(event.currentTarget.value)}
                            maxLength={MAX_MEMO_LENGTH}
                            placeholder={t('checker.detailMemoPlaceholder')}
                            rows={CHART_MEMO_TEXTAREA_ROWS}
                        />
                        <p className='text-xs text-muted-foreground'>{t('checker.detailMemoHint')}</p>
                    </div>
                </div>

                <DialogFooter>
                    {isAuthenticated ? (
                        <Button disabled={isSaving || isSaveDisabled} onClick={handleSave}>
                            {isSaving ? t('common.saving') : t('checker.detailSave')}
                        </Button>
                    ) : (
                        <div className='flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                            <p className='text-xs text-muted-foreground'>{t('checker.recordRequiresSignIn')}</p>
                            <Button onClick={onRequestSignIn}>{t('navigation.signIn')}</Button>
                        </div>
                    )}
                </DialogFooter>
            </LocalizedDialogContent>
        </Dialog>
    )
}
