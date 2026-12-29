'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, GripVertical } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { PropertyIcon } from '@features/memo/database/property-icon'
import type { AskedQuestion } from '@features/memo/form/question-fields'

type FormQuestionRowProps = PropsWithChildren<{ asked: AskedQuestion; isOpened: boolean; onToggle: () => void }>

/** A question in the list of a form. What can be said about it opens below. */
export const FormQuestionRow: FC<FormQuestionRowProps> = ({ asked: { question, property }, isOpened, onToggle, children }) => {
    const t = useTranslations('memo')
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: property.id })
    const name = question.text ?? property.name

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn('bg-card', isDragging && 'relative z-10 opacity-80')}>
            <div className='flex h-10 items-center gap-1 border-b border-border px-1'>
                <Button
                    ref={setActivatorNodeRef}
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    aria-label={t('database.drag', { name })}
                    className='cursor-grab touch-none text-muted-foreground'
                    {...attributes}
                    {...listeners}>
                    <GripVertical aria-hidden='true' />
                </Button>
                <button
                    type='button'
                    aria-expanded={isOpened}
                    aria-label={t('form.questionEdit', { name })}
                    onClick={onToggle}
                    className='flex h-full min-w-0 flex-1 items-center gap-2 pe-2 text-start text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    <PropertyIcon type={property.type} />
                    <span className='min-w-0 flex-1 truncate leading-normal font-medium'>{name}</span>
                    {question.isRequired ? <span className='shrink-0 text-2xs text-muted-foreground'>{t('form.required')}</span> : null}
                    <ChevronDown
                        aria-hidden='true'
                        className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', isOpened && 'rotate-180')}
                    />
                </button>
            </div>
            {isOpened ? children : null}
        </div>
    )
}
