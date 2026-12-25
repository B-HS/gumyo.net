'use client'

import { type FC, useId } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { DIFFICULTIES, RANKS } from '@entities/iidx-rank/catalog/catalog.dto'
import { countActiveFilters } from '@features/iidx-rank/checker-filters/filter-charts'
import { CHECKER_FILTER_ALL, CHECKER_RANK_NONE, type CheckerView } from '@shared/iidx-rank/constants/checker'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type CheckerFiltersProps = {
    view: CheckerView
    versions: readonly string[]
    catalogCount: number
    resultCount: number
    isRecordsPending: boolean
    onViewChange: (changes: Partial<CheckerView>) => void
    onReset: () => void
}

export const CheckerFilters: FC<CheckerFiltersProps> = ({ view, versions, catalogCount, resultCount, isRecordsPending, onViewChange, onReset }) => {
    const t = useTranslations()
    const fieldId = useId()

    const searchId = `${fieldId}-search`
    const difficultyId = `${fieldId}-difficulty`
    const versionId = `${fieldId}-version`
    const rankId = `${fieldId}-rank`
    const isResultPending = isRecordsPending && view.isUnplayedOnly
    const difficultyOptions = [
        { value: CHECKER_FILTER_ALL, label: t('checker.allDifficulties') },
        ...DIFFICULTIES.map((item) => ({ value: item, label: t(`difficulty.${item}`) })),
    ]
    const versionOptions = [{ value: CHECKER_FILTER_ALL, label: t('checker.allVersions') }, ...versions.map((item) => ({ value: item, label: item }))]
    const rankOptions = [
        { value: CHECKER_FILTER_ALL, label: t('checker.allRanks') },
        { value: CHECKER_RANK_NONE, label: t('checker.noRank') },
        ...RANKS.map((item) => ({ value: item, label: t(`rank.${item}`) })),
    ]

    return (
        <div className='grid gap-5'>
            <FieldGroup>
                <FormField label={t('checker.searchLabel')} htmlFor={searchId}>
                    <Input
                        id={searchId}
                        type='search'
                        value={view.search}
                        onChange={(event) => onViewChange({ search: event.target.value })}
                        placeholder={t('checker.searchPlaceholder')}
                    />
                </FormField>
                <FormField label={t('checker.difficultyLabel')} htmlFor={difficultyId}>
                    <OptionSelect
                        id={difficultyId}
                        options={difficultyOptions}
                        value={view.difficulty}
                        onValueChange={(difficulty) => onViewChange({ difficulty })}
                    />
                </FormField>
                <FormField label={t('checker.versionLabel')} htmlFor={versionId}>
                    <OptionSelect
                        id={versionId}
                        options={versionOptions}
                        value={view.version}
                        onValueChange={(version) => onViewChange({ version })}
                    />
                </FormField>
                <FormField label={t('checker.rankLabel')} htmlFor={rankId}>
                    <OptionSelect id={rankId} options={rankOptions} value={view.rank} onValueChange={(rank) => onViewChange({ rank })} />
                </FormField>
            </FieldGroup>

            <div className='grid gap-3 border-t border-border pt-4'>
                <CheckboxField
                    label={t('checker.personalOnly')}
                    checked={view.isPersonalOnly}
                    onCheckedChange={(isPersonalOnly) => onViewChange({ isPersonalOnly })}
                />
                <CheckboxField
                    label={t('checker.unplayedOnly')}
                    checked={view.isUnplayedOnly}
                    disabled={isRecordsPending}
                    onCheckedChange={(isUnplayedOnly) => onViewChange({ isUnplayedOnly })}
                />
            </div>

            <div className='flex min-w-0 items-center justify-between gap-3'>
                <div aria-live='polite' aria-busy={isResultPending} className='min-w-0 text-xs text-muted-foreground'>
                    {isResultPending ? (
                        <>
                            <span className='sr-only'>{t('checker.loadingRecords')}</span>
                            <Skeleton className='h-4 w-36' />
                        </>
                    ) : (
                        t('checker.resultSummary', { visible: resultCount, total: catalogCount })
                    )}
                </div>
                <Button variant='outline' size='sm' disabled={countActiveFilters(view) === 0} className='shrink-0' onClick={onReset}>
                    {t('checker.resetFilters')}
                </Button>
            </div>
        </div>
    )
}
