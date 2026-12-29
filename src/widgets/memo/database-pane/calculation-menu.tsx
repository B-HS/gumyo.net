'use client'

import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CalculationFunction, MemoProperty } from '@entities/memo/database/database.schema'
import { calculateRows, listCalculations } from '@entities/memo/database/row-calculation'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useCalculatedText } from '@features/memo/database-view/use-calculated-text'
import { ActionMenu } from '@shared/ui/action-menu'

type CalculationMenuProps = {
    property: MemoProperty
    rows: readonly MemoPage[]
    chosen: CalculationFunction | null
    isLocked: boolean
    onChoose: (name: CalculationFunction | null) => void
}

/** What the values of a column come to. A press chooses another calculation. */
export const CalculationMenu: FC<CalculationMenuProps> = ({ property, rows, chosen, isLocked, onChoose }) => {
    const t = useTranslations('memo')
    const { getFunctionName, writeCalculated } = useCalculatedText()

    const text =
        chosen === null ? null : (
            <>
                <span className='shrink-0 text-muted-foreground'>{getFunctionName(chosen)}</span>
                <span className='min-w-0 truncate font-mono text-foreground tabular-nums'>
                    {writeCalculated(calculateRows(rows, property, chosen), property)}
                </span>
            </>
        )
    const className = 'flex h-8 w-full min-w-0 items-center justify-end gap-1.5 px-2.5 text-2xs leading-normal'

    if (isLocked) return <span className={className}>{text}</span>

    const choices = [null, ...listCalculations(property)]
    return (
        <ActionMenu
            align='end'
            trigger={
                <button
                    type='button'
                    aria-label={chosen === null ? t('database.calculateOf', { name: property.name }) : undefined}
                    className={cn(
                        className,
                        'text-muted-foreground transition outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset data-[state=open]:bg-muted/60',
                        chosen === null &&
                            'opacity-0 group-hover/foot:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100',
                    )}>
                    {text ?? t('database.calculate')}
                </button>
            }
            items={choices.map((name) => ({
                key: name ?? 'none',
                label: name === null ? t('database.calculationNone') : getFunctionName(name),
                icon: <Check className={cn(name !== chosen && 'invisible')} />,
                onSelect: () => onChoose(name),
            }))}
        />
    )
}
