'use client'

import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Textarea } from '@sharpening/core/components/textarea'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { FILL_LIMIT } from '@features/memo/ai-writing/fill-task'
import { useAiFill } from '@features/memo/ai-writing/use-ai-fill'
import { useAiChoices } from '@features/memo/ask/use-ai-choices'
import { useAskError } from '@features/memo/ask/use-ask-error'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import { useValueText } from '@features/memo/database/use-value-text'
import { openHref } from '@features/memo/memo-link/open-href'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { ASK_PATH } from '@shared/memo/constants/site'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { EmptyState } from '@shared/ui/empty-state'
import { FormField } from '@shared/ui/form-field'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type AiFillDialogProps = {
    source: MemoSource
    property: MemoProperty
    rows: readonly MemoPage[]
    onOpenChange: (isOpen: boolean) => void
}

const INSTRUCTION_MAX_LENGTH = 1000
const INSTRUCTION_KEY = 'memo-ai-fill:'

/** Has an AI fill in one property of many rows, only when the user presses for it. The values go into the table after they were seen. */
export const AiFillDialog: FC<AiFillDialogProps> = ({ source, property, rows, onOpenChange }) => {
    const id = useId()
    const [instruction, setInstruction] = useState(() => readStoredValue(`${INSTRUCTION_KEY}${property.id}`) ?? '')
    const [isEmptyOnly, setIsEmptyOnly] = useState(true)
    const [withText, setWithText] = useState(true)

    const t = useTranslations('memo')
    const getName = usePageName()
    const { writeCell, writeValue } = useValueText()
    const { changeCells } = useRowCommands()
    const { options, chosen, isLoading, hasAny, choose } = useAiChoices()
    const { fill, start, stop } = useAiFill()
    const getError = useAskError()

    const wanted = rows.filter((row) => row.encryption === null && (!isEmptyOnly || readRowValue(row, property) === null)).slice(0, FILL_LIMIT)
    const found = fill.cells.flatMap((cell) => {
        const page = rows.find((row) => row.id === cell.rowId)
        return page === undefined ? [] : [{ page, value: cell.value }]
    })
    const isFilling = fill.status === 'filling'

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        event.stopPropagation()
        if (chosen === null || wanted.length === 0) return
        const words = instruction.trim()
        writeStoredValue(`${INSTRUCTION_KEY}${property.id}`, words)
        const others = source.properties.filter(({ id: otherId, type }) => otherId !== property.id && type !== 'title')
        const asked = wanted.map((row) => ({
            id: row.id,
            title: getName(row),
            facts: others.map((other) => ({ name: other.name, value: writeCell(row, other) })).filter(({ value }) => value !== ''),
            text: '',
        }))
        void start({ choice: chosen.choice, property, instruction: words, rows: asked, withText })
    }

    const handleApply = () => {
        changeCells(
            found.map(({ page, value }) => ({ page, property, value })),
            t('aiFill.applied', { count: found.length }),
        )
        onOpenChange(false)
    }

    const renderForm = () => (
        <form onSubmit={handleSubmit} className='flex min-h-0 flex-col'>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <FormField label={t('aiFill.instruction')} htmlFor={`${id}-instruction`} hint={t('aiFill.instructionHint')}>
                    <Textarea
                        id={`${id}-instruction`}
                        rows={2}
                        maxLength={INSTRUCTION_MAX_LENGTH}
                        value={instruction}
                        placeholder={t('aiFill.placeholder')}
                        onChange={(event) => setInstruction(event.target.value)}
                    />
                </FormField>
                <FormField label={t('askModel')} htmlFor={`${id}-model`}>
                    <OptionSelect
                        id={`${id}-model`}
                        value={chosen?.key ?? ''}
                        options={options.map(({ key, label }) => ({ value: key, label }))}
                        onValueChange={choose}
                    />
                </FormField>
                <CheckboxField label={t('aiFill.emptyOnly')} checked={isEmptyOnly} onCheckedChange={setIsEmptyOnly} />
                <CheckboxField label={t('aiFill.withText')} description={t('aiFill.withTextHint')} checked={withText} onCheckedChange={setWithText} />
            </ScrollFrame>
            <DialogFooter>
                <Button type='button' size='sm' variant='ghost' onClick={() => onOpenChange(false)}>
                    {t('cancel')}
                </Button>
                <Button type='submit' size='sm' disabled={chosen === null || wanted.length === 0}>
                    {t('aiFill.start', { count: wanted.length })}
                </Button>
            </DialogFooter>
        </form>
    )

    const renderResult = () => (
        <>
            {isFilling ? (
                <div className='shrink-0 border-b border-border p-4'>
                    <LabeledProgress
                        label={t('aiFill.filling')}
                        value={fill.doneCount}
                        max={wanted.length}
                        valueText={`${fill.doneCount}/${wanted.length}`}
                    />
                </div>
            ) : null}
            {fill.error === null ? null : (
                <p role='alert' className='shrink-0 border-b border-border px-4 py-2.5 text-xs leading-5 text-destructive'>
                    {getError(fill.error)}
                </p>
            )}
            {found.length === 0 && !isFilling ? (
                <p className='px-4 py-6 text-center text-xs leading-normal text-muted-foreground'>{t('aiFill.nothing')}</p>
            ) : (
                <ScrollFrame className='max-h-[50dvh]' viewportClassName='overscroll-contain'>
                    <dl>
                        {found.map(({ page, value }) => (
                            <div key={page.id} className='flex min-w-0 gap-3 border-b border-border px-4 py-2 text-xs leading-5 last:border-b-0'>
                                <dt className='w-2/5 shrink-0 truncate text-muted-foreground'>{getName(page)}</dt>
                                <dd className='min-w-0 flex-1 wrap-anywhere'>{writeValue(property, value)}</dd>
                            </div>
                        ))}
                    </dl>
                </ScrollFrame>
            )}
            <DialogFooter>
                {isFilling ? (
                    <Button type='button' size='sm' variant='outline' onClick={stop}>
                        {t('askStop')}
                    </Button>
                ) : (
                    <>
                        <Button type='button' size='sm' variant='ghost' onClick={() => onOpenChange(false)}>
                            {t('cancel')}
                        </Button>
                        <Button type='button' size='sm' disabled={found.length === 0} onClick={handleApply}>
                            {t('aiFill.apply', { count: found.length })}
                        </Button>
                    </>
                )}
            </DialogFooter>
        </>
    )

    const renderBody = () => {
        if (!hasAny && !isLoading)
            return (
                <EmptyState
                    size='section'
                    title={t('askSetupTitle')}
                    description={t('askSetupDescription')}
                    action={
                        <Button type='button' size='sm' onClick={() => openHref(ASK_PATH)}>
                            {t('aiConnect')}
                        </Button>
                    }
                />
            )
        return fill.status === 'idle' ? renderForm() : renderResult()
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='ai-fill-dialog' className='max-w-lg'>
                <DialogHeader>
                    <DialogTitle>{t('aiFill.title', { name: property.name })}</DialogTitle>
                    <DialogDescription>{t('aiFill.description')}</DialogDescription>
                </DialogHeader>
                {renderBody()}
            </DialogContent>
        </Dialog>
    )
}
