import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import type { useClipCommands } from '@features/memo-clip/use-clip-commands'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type MemoClipFormProps = {
    kind: ConnectionTarget['kind']
    sourceTitle: string
    onClip: ReturnType<typeof useClipCommands>['clip']
    onDone: () => void
}

const TITLE_LIMIT = 500

/** A new memo about something. Without a title the hub calls it like that. */
export const MemoClipForm: FC<MemoClipFormProps> = ({ kind, sourceTitle, onClip, onDone }) => {
    const titleId = useId()
    const [title, setTitle] = useState(sourceTitle.slice(0, TITLE_LIMIT))
    const [isTask, setIsTask] = useState(false)
    const [includesText, setIncludesText] = useState(false)
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memoClip')

    const submit = async () => {
        setIsPending(true)
        const isDone = await onClip({ title: title.trim(), isTask, includesText })
        setIsPending(false)
        if (isDone) onDone()
    }

    const renderHint = () => {
        if (kind !== 'article' && kind !== 'file') return null
        return <p className='text-2xs leading-normal text-muted-foreground'>{t(kind === 'article' ? 'articleHint' : 'fileHint')}</p>
    }

    return (
        <DialogForm submitLabel={t('create')} cancelLabel={t('cancel')} canSubmit isPending={isPending} onSubmit={() => void submit()}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <FormField label={t('name')} htmlFor={titleId}>
                    <Input
                        id={titleId}
                        value={title}
                        maxLength={TITLE_LIMIT}
                        autoComplete='off'
                        placeholder={sourceTitle}
                        onChange={({ target }) => setTitle(target.value)}
                    />
                </FormField>
                <CheckboxField label={t('isTask')} checked={isTask} onCheckedChange={setIsTask} />
                {kind === 'mail' ? (
                    <CheckboxField
                        label={t('includesText')}
                        description={t('includesTextHint')}
                        checked={includesText}
                        onCheckedChange={setIncludesText}
                    />
                ) : null}
                {renderHint()}
            </ScrollFrame>
        </DialogForm>
    )
}
