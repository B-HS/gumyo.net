'use client'

import { type FC, type ReactNode, useId } from 'react'
import { BarSearchInput } from '@shared/ui/bar-search-input'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type Choice = { id: string; title: string; detail: ReactNode; icon: ReactNode }

type ChoiceListProps = {
    label: string
    text: string
    onTextChange: (text: string) => void
    choices: readonly Choice[]
    isLoading: boolean
    emptyText: string
    isDisabled: boolean
    onChoose: (id: string) => void
    /** Stands below the choices, such as the end of a list that goes on. */
    end?: ReactNode
}

const MAX_LENGTH = 200
const SKELETON_COUNT = 4

/** Finds one thing by its name. A press takes it. */
export const ChoiceList: FC<ChoiceListProps> = ({ label, text, onTextChange, choices, isLoading, emptyText, isDisabled, onChoose, end }) => {
    const id = useId()

    const renderChoices = () => {
        if (isLoading) return <ListSkeleton label={label} variant='double' count={SKELETON_COUNT} />
        if (choices.length === 0) return <p className='px-4 py-6 text-center text-xs leading-normal text-muted-foreground'>{emptyText}</p>
        return (
            <ul>
                {choices.map(({ id: key, title, detail, icon }) => (
                    <li key={key} className='border-b border-border last:border-b-0'>
                        <button
                            type='button'
                            disabled={isDisabled}
                            onClick={() => onChoose(key)}
                            className='flex min-h-12 w-full items-center gap-2.5 px-4 py-2 text-start outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground'>
                            {icon}
                            <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                                <span className='truncate text-xs leading-normal font-medium'>{title}</span>
                                <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>{detail}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        )
    }

    return (
        <div className='flex min-h-0 flex-col'>
            <label htmlFor={id} className='relative flex h-11 shrink-0 items-stretch border-b border-border'>
                <BarSearchInput
                    id={id}
                    aria-label={label}
                    placeholder={label}
                    value={text}
                    maxLength={MAX_LENGTH}
                    onChange={({ target }) => onTextChange(target.value)}
                />
            </label>
            <ScrollFrame className='h-80'>
                {renderChoices()}
                {end}
            </ScrollFrame>
        </div>
    )
}
