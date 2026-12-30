'use client'

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import { Bell } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { type MemoDateValue, memoDateSchema } from '@entities/memo/database/value.schema'
import { DatePickerForm } from '@features/memo/database/date-picker-form'
import { useValueText } from '@features/memo/database/use-value-text'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const DATE_FORMAT = { day: 'full', time: 'twenty_four_hours' } as const
const DATE_CLASS = 'inline-flex items-baseline gap-1 rounded-[var(--sp-radius-control)] bg-muted px-1 text-start text-xs tabular-nums'

/** A date between the letters of a line, with the bell of its reminder. A press changes both. */
export const BodyDate: FC<Pick<NodeViewProps, 'editor' | 'node' | 'updateAttributes' | 'deleteNode'>> = ({
    editor,
    node: { attrs },
    updateAttributes,
    deleteNode,
}) => {
    const t = useTranslations('memo')
    const { writeDate } = useValueText()

    const { success, data: date } = memoDateSchema.safeParse(attrs)
    const hasReminder = success && (date.reminder ?? null) !== null
    const content = (
        <>
            {success ? writeDate(date, DATE_FORMAT) : t('dateUnknown')}
            {hasReminder ? <Bell role='img' aria-label={t('reminder')} className='size-3 self-center' /> : null}
        </>
    )

    const handleChange = (next: MemoDateValue | null) => {
        if (next === null) {
            deleteNode()
            return
        }
        const reminder = next.reminder ?? null
        const { reminderId }: Record<string, unknown> = attrs
        updateAttributes({ ...next, reminder, reminderId: reminder === null ? null : (reminderId ?? crypto.randomUUID()) })
    }

    if (!editor.isEditable)
        return (
            <NodeViewWrapper as='span'>
                <span className={DATE_CLASS}>{content}</span>
            </NodeViewWrapper>
        )

    return (
        <NodeViewWrapper as='span'>
            <Popover>
                <PopoverTrigger asChild>
                    <button
                        type='button'
                        className={`${DATE_CLASS} outline-none hover:bg-foreground/12 focus-visible:ring-1 focus-visible:ring-ring`}>
                        {content}
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    align='start'
                    aria-label={t('blockName.date')}
                    onKeyDown={(event) => event.stopPropagation()}
                    className='flex max-h-(--radix-popover-content-available-height) w-auto flex-col'>
                    <ScrollFrame contentClassName='flex flex-col'>
                        <DatePickerForm value={success ? date : null} onChange={handleChange} />
                    </ScrollFrame>
                </PopoverContent>
            </Popover>
        </NodeViewWrapper>
    )
}
