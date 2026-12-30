'use client'

import { Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type FileListFormProps = { rowId: string; value: MemoValue | null; onChange: (value: MemoValue | null) => void }

const FileRow: FC<{ id: string; onRemove: () => void }> = ({ id, onRemove }) => {
    const t = useTranslations('memo')
    const { info } = useMemoFile(id, true)
    const { download } = useFileActions()
    const name = info?.name ?? t('database.fileUnknown')

    return (
        <li className='flex h-9 items-center gap-1 border-b border-border ps-3 pe-1'>
            <button
                type='button'
                onClick={() => void download(id, name)}
                className='min-w-0 flex-1 truncate text-start text-xs leading-normal outline-none hover:underline focus-visible:underline'>
                {name}
            </button>
            <Button type='button' variant='ghost' size='icon-sm' aria-label={t('database.fileTake', { name })} onClick={onRemove}>
                <X aria-hidden='true' />
            </Button>
        </li>
    )
}

/** The files of a cell. The hub only takes the value once it has the file, so a new one shows up when it has arrived there. */
export const FileListForm: FC<FileListFormProps> = ({ rowId, value, onChange }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo')
    const { files, addValueFiles } = useMemoStore()

    const ids = value !== null && 'files' in value ? value.files : []
    const save = (next: readonly string[]) => onChange(next.length === 0 ? null : { files: next })

    const handleAdd = async (picked: readonly File[]) => {
        if (picked.length === 0) return
        try {
            const added = await addValueFiles(rowId, picked)
            const arrived = await Promise.all(added.map(async ({ id }) => ((await files.waitForArrival(id)) ? [id] : [])))
            save([...ids, ...arrived.flat()])
            if (arrived.some((found) => found.length === 0)) toast.error(t('fileRefusedLarge'))
        } catch {
            toast.error(t('fileRefusedLarge'))
        }
    }

    return (
        <div className='flex min-h-0 flex-col'>
            <ScrollFrame className='max-h-56'>
                <ul>
                    {ids.map((id) => (
                        <FileRow key={id} id={id} onRemove={() => save(ids.filter((other) => other !== id))} />
                    ))}
                </ul>
            </ScrollFrame>
            {ids.length === 0 ? <p className='px-3 py-4 text-center text-2xs text-muted-foreground'>{t('database.fileNone')}</p> : null}
            <FilePickerInput ref={inputRef} multiple onSelect={(picked) => void handleAdd(picked)} />
            <div className='flex h-9 items-stretch border-t border-border'>
                <Button type='button' variant='ghost' size='bar-sm' onClick={() => inputRef.current?.click()} className='flex-1'>
                    <Plus aria-hidden='true' />
                    {t('database.fileAdd')}
                </Button>
            </div>
        </div>
    )
}
