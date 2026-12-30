'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useId, useRef, useState } from 'react'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { listProperties, listRows } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import {
    FORMULA_FUNCTIONS,
    type FormulaFunctionGroup,
    insertIntoFormula,
    readWordBefore,
    writePropertyCall,
} from '@entities/memo/database/formula-text'
import { formulaCheckQueryOptions } from '@entities/memo/database/hub-values.query'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { useValueText } from '@features/memo/database/use-value-text'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useDebounce } from '@shared/hooks/use-debounce'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type FormulaFieldProps = {
    source: MemoSource
    /** The formula itself, which it cannot read. */
    propertyId: string | null
    expression: string
    onChange: (expression: string) => void
}

const CHECK_DELAY_MS = 300
const MAX_LENGTH = 10_000
const MAX_ROWS = 50
const GROUPS: readonly FormulaFunctionGroup[] = ['logic', 'number', 'text', 'date', 'list', 'row']
const RESULT_TYPES = ['text', 'number', 'checkbox', 'date', 'person', 'page', 'list'] as const

const CHOICE_CLASS =
    'flex h-7 max-w-full items-center gap-1.5 border border-border bg-background px-2 text-2xs outline-none transition-colors hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring pointer-coarse:h-9'

/** Writes a formula with the names of the properties. While the user pauses, the hub says what is wrong with it and what it comes to. */
export const FormulaField: FC<FormulaFieldProps> = ({ source, propertyId, expression, onChange }) => {
    const fieldRef = useRef<HTMLTextAreaElement>(null)
    const wantedCaretRef = useRef<number | null>(null)
    const id = useId()
    const [caret, setCaret] = useState(expression.length)
    const [chosenRowId, setChosenRowId] = useState<string | null>(null)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const { writeMade } = useValueText()

    const rows = listRows(pages, source.id).slice(0, MAX_ROWS)
    const row = rows.find((page) => page.id === chosenRowId) ?? rows[0]
    const checked = useDebounce(expression.trim(), CHECK_DELAY_MS)
    const { data: check, isError } = useQuery({
        ...formulaCheckQueryOptions(source.id, checked, row?.id ?? null),
        enabled: checked !== '',
        placeholderData: (former) => former,
    })

    const properties = listProperties(source).filter((property) => property.id !== propertyId)
    const word = readWordBefore(expression, caret).toLowerCase()
    const fits = (name: string) => name.toLowerCase().includes(word)
    const isSearching = word !== '' && (properties.some(({ name }) => fits(name)) || Object.values(FORMULA_FUNCTIONS).flat().some(fits))
    const isShown = (name: string) => !isSearching || fits(name)

    const insert = (inserted: string) => {
        const next = insertIntoFormula(expression, caret, inserted, isSearching)
        wantedCaretRef.current = next.caret
        setCaret(next.caret)
        onChange(next.expression)
        fieldRef.current?.focus()
    }

    const describeCheck = () => {
        if (checked === '') return t('database.formulaHint')
        if (isError) return t('database.needsConnection')
        if (check === undefined) return t('database.formulaChecking')
        if (check.error !== null) return t('database.formulaError', { place: check.error.position + 1, message: check.error.message })
        const type = RESULT_TYPES.find((name) => name === check.result?.type)
        const kind = type === undefined ? '' : t(`database.madeType.${type}`)
        return check.value === null || row === undefined
            ? t('database.formulaResultEmpty', { kind })
            : t('database.formulaResult', { kind, value: writeMade(check.value, {}) })
    }

    useEffect(() => {
        const wanted = wantedCaretRef.current
        if (wanted === null) return
        wantedCaretRef.current = null
        fieldRef.current?.setSelectionRange(wanted, wanted)
    }, [expression])

    const hasError = checked !== '' && check !== undefined && check.error !== null

    return (
        <div className='flex flex-col gap-3'>
            <FormField label={t('database.propertyType.formula')} htmlFor={`${id}-formula`}>
                <Textarea
                    ref={fieldRef}
                    id={`${id}-formula`}
                    spellCheck={false}
                    autoComplete='off'
                    autoCapitalize='off'
                    rows={4}
                    maxLength={MAX_LENGTH}
                    value={expression}
                    aria-invalid={hasError}
                    aria-describedby={`${id}-check`}
                    onChange={(event) => {
                        setCaret(event.target.selectionStart)
                        onChange(event.target.value)
                    }}
                    onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
                    className='field-sizing-content max-h-48 min-h-20 resize-none font-mono text-xs leading-5 max-md:text-base'
                />
                <p
                    id={`${id}-check`}
                    role='status'
                    className={cn('text-2xs leading-4 wrap-anywhere', hasError ? 'text-destructive' : 'text-muted-foreground')}>
                    {describeCheck()}
                </p>
            </FormField>
            {row === undefined ? null : (
                <FormField label={t('database.formulaRow')} htmlFor={`${id}-row`}>
                    <OptionSelect
                        id={`${id}-row`}
                        options={rows.map((page) => ({ value: page.id, label: getName(page) }))}
                        value={row.id}
                        onValueChange={setChosenRowId}
                    />
                </FormField>
            )}
            <ScrollFrame className='max-h-52 border border-border bg-muted/35' contentClassName='flex flex-col gap-3 p-3'>
                <section aria-label={t('database.properties')} className='flex flex-wrap gap-1.5'>
                    {properties
                        .filter(({ name }) => isShown(name))
                        .map((property) => (
                            <button key={property.id} type='button' onClick={() => insert(writePropertyCall(property.name))} className={CHOICE_CLASS}>
                                <PropertyIcon type={property.type} className='size-3' />
                                <span className='truncate leading-normal'>{property.name}</span>
                            </button>
                        ))}
                </section>
                {GROUPS.map((group) => {
                    const names = FORMULA_FUNCTIONS[group].filter(isShown)
                    if (names.length === 0) return null
                    return (
                        <section key={group} aria-labelledby={`${id}-${group}`} className='flex flex-col gap-1.5'>
                            <h3 id={`${id}-${group}`} className='text-2xs leading-4 text-muted-foreground'>
                                {t(`database.formulaGroup.${group}`)}
                            </h3>
                            <div className='flex flex-wrap gap-1.5'>
                                {names.map((name) => (
                                    <button key={name} type='button' onClick={() => insert(`${name}()`)} className={cn(CHOICE_CLASS, 'font-mono')}>
                                        {name}
                                    </button>
                                ))}
                            </div>
                        </section>
                    )
                })}
            </ScrollFrame>
        </div>
    )
}
