'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoOption } from '@entities/memo/database/database.schema'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type ChoiceChipsProps = {
    label: string
    choices: readonly (Pick<MemoOption, 'id' | 'name'> & { color?: MemoOption['color'] })[]
    chosen: readonly string[]
    onChange: (ids: readonly string[]) => void
}

/** Several things to choose from, all of them in sight. */
export const ChoiceChips: FC<ChoiceChipsProps> = ({ label, choices, chosen, onChange }) => {
    const t = useTranslations('memo')
    if (choices.length === 0) return <p className='text-2xs leading-4 text-muted-foreground'>{t('database.optionNone')}</p>

    return (
        <ScrollFrame className='max-h-24'>
            <ul aria-label={label} className='flex flex-wrap gap-1.5 pointer-coarse:gap-2.5'>
                {choices.map(({ id, name, color }) => {
                    const isChosen = chosen.includes(id)
                    return (
                        <li key={id} className='flex max-w-full min-w-0'>
                            <button
                                type='button'
                                aria-pressed={isChosen}
                                onClick={() => onChange(isChosen ? chosen.filter((other) => other !== id) : [...chosen, id])}
                                className={cn(
                                    badgeVariants({ variant: isChosen ? 'default' : 'outline' }),
                                    'relative min-w-0 gap-1.5 outline-none focus-visible:border-ring',
                                    COARSE_POINTER_TOUCH_TARGET,
                                )}>
                                {color === undefined ? null : (
                                    <ColorSwatch size={8} className={cn('border-0', OPTION_COLOR_CLASS[color ?? 'gray'])} />
                                )}
                                <span className='truncate leading-normal'>{name}</span>
                            </button>
                        </li>
                    )
                })}
            </ul>
        </ScrollFrame>
    )
}
