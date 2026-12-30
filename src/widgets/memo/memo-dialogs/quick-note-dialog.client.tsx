'use client'

import { useQuery } from '@tanstack/react-query'
import { FileText, Link2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Textarea } from '@sharpening/core/components/textarea'
import { quickNoteApi } from '@entities/memo/quick-note/quick-note.api'
import { quickNotesAboutQueryOptions } from '@entities/memo/quick-note/quick-note.query'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { createPageHref } from '@shared/memo/lib/memo-route'
import type { SharedNote } from '@shared/memo/lib/quick-note-address'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type QuickNoteDialogProps = { note: SharedNote; onOpenChange: (isOpen: boolean) => void }

type QuickNoteFormProps = {
    note: SharedNote
    textRef: RefObject<HTMLTextAreaElement | null>
    isPending: boolean
    hasFailed: boolean
    onSubmit: (text: string) => void
    /** Leaves for a memo that was already there. */
    onLeave: () => void
}

const SHOWN_NOTES = 3

/** The address, when nothing else was pasted. */
const readPastedUrl = (text: string) => {
    const pasted = text.trim()
    return /^https?:\/\/\S+$/.test(pasted) && URL.canParse(pasted) ? pasted : null
}

const QuickNoteForm: FC<QuickNoteFormProps> = ({ note: { text: sharedText, url, title }, textRef, isPending, hasFailed, onSubmit, onLeave }) => {
    const [text, setText] = useState(sharedText)
    const [pastedUrl, setPastedUrl] = useState<string | null>(null)

    const id = useId()
    const t = useTranslations('memo')

    const getName = usePageName()
    const { data: found = [] } = useQuery(quickNotesAboutQueryOptions(url ?? pastedUrl))

    const submit = () => onSubmit(text.trim())

    return (
        <DialogForm
            submitLabel={t('quickNoteSubmit')}
            cancelLabel={t('cancel')}
            isPending={isPending}
            canSubmit={text.trim() !== '' || url !== null}
            onSubmit={submit}>
            <ScrollFrame contentClassName='flex flex-col gap-3 p-4'>
                {url === null ? null : (
                    <div className='flex min-w-0 flex-col gap-0.5 border border-border bg-muted/20 px-3 py-2'>
                        {title === '' ? null : <span className='truncate text-xs leading-5 font-medium'>{title}</span>}
                        <span className='flex min-w-0 items-center gap-1.5 text-2xs leading-4 text-muted-foreground'>
                            <Link2 aria-hidden='true' className='size-3 shrink-0' />
                            <span className='truncate'>{formatLinkHost(url)}</span>
                        </span>
                    </div>
                )}
                <FormField label={t('quickNoteText')} htmlFor={id} error={hasFailed ? t('quickNoteFailed') : undefined}>
                    <Textarea
                        ref={textRef}
                        id={id}
                        rows={5}
                        value={text}
                        aria-invalid={hasFailed || undefined}
                        aria-describedby={hasFailed ? `${id}-error` : undefined}
                        onChange={(event) => setText(event.target.value)}
                        onPaste={(event) => setPastedUrl(readPastedUrl(event.clipboardData.getData('text/plain')) ?? pastedUrl)}
                        onKeyDown={(event) => {
                            if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || isPending) return
                            event.preventDefault()
                            event.currentTarget.form?.requestSubmit()
                        }}
                    />
                </FormField>
                {found.length === 0 ? null : (
                    <section aria-label={t('quickNoteFound')} className='flex min-w-0 flex-col border border-border'>
                        <p className='border-b border-border bg-muted/30 px-3 py-1.5 text-2xs leading-4 text-muted-foreground'>
                            {t('quickNoteFound')}
                        </p>
                        <ul className='divide-y divide-border'>
                            {found.slice(0, SHOWN_NOTES).map((page) => (
                                <li key={page.id}>
                                    <MemoLink
                                        href={createPageHref(page.id, { type: 'all' })}
                                        onClick={onLeave}
                                        className='flex min-w-0 items-center gap-2 px-3 py-2 text-xs leading-5 outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                                        <FileText aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                                        <span className='truncate'>{getName(page)}</span>
                                    </MemoLink>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Writes something down without choosing where. The hub puts it below the last quick note or makes a new one. */
export const QuickNoteDialog: FC<QuickNoteDialogProps> = ({ note, onOpenChange }) => {
    const textRef = useRef<HTMLTextAreaElement>(null)
    const [id] = useState(() => crypto.randomUUID())
    const [hasFailed, setHasFailed] = useState(false)

    const t = useTranslations('memo')
    const store = useMemoStore()

    const handleSubmit = async (text: string) => {
        setHasFailed(false)
        try {
            const { page } = await quickNoteApi.write({ id, text, url: note.url ?? undefined, title: note.title || undefined })
            void store.sync()
            toast(t('quickNoteWritten'), {
                action: { label: t('quickNoteOpen'), onClick: () => void openHref(createPageHref(page.id, { type: 'all' })) },
            })
            return true
        } catch {
            setHasFailed(true)
            return false
        }
    }

    return (
        <SubmitDialog
            slot='quick-note-dialog'
            open
            title={t('quickNote')}
            description={t('quickNoteDescription')}
            initialFocusRef={textRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <QuickNoteForm
                    note={note}
                    textRef={textRef}
                    isPending={isPending}
                    hasFailed={hasFailed}
                    onSubmit={(text) => submit(handleSubmit(text))}
                    onLeave={() => onOpenChange(false)}
                />
            )}
        </SubmitDialog>
    )
}
