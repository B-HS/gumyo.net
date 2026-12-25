'use client'

import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { mailboxAccountsQueryOptions } from '@entities/mailbox/mailbox-account.query'
import { mailboxDraftQueryOptions } from '@entities/mailbox/mailbox-draft.query'
import { useSendMail } from '@entities/mailbox/mailbox-send.query'
import type { SendMailParams } from '@entities/mailbox/mailbox.type'
import { ComposeSkeleton } from '@features/mail/compose-fields/compose-skeleton'
import { useIsCompact } from '@shared/mail/hooks/use-is-compact'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { useDraftAutosave } from '@widgets/mail/compose-dialog/use-draft-autosave'
import { ComposeForm, type ComposeFormProps } from '@widgets/mail/compose-form/compose-form.client'
import { buildSignatureHtml } from '@widgets/mail/compose-form/signature'

const FIRST_FORM_FIELD_SELECTOR = 'form [role="combobox"]:not([disabled])'
const COMPACT_CONTENT_CLASS_NAME = 'h-dvh max-h-dvh w-screen max-w-none border-0 pt-[env(safe-area-inset-top)]'
const DESKTOP_CONTENT_CLASS_NAME = 'h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl'

type UploadCleanup = Parameters<NonNullable<ComposeFormProps['onCleanup']>>[0]

export type ComposeDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    defaultAccountId: number
    draftMessageId?: number
}

export const ComposeDialog: FC<ComposeDialogProps> = ({ open, onOpenChange, defaultAccountId, draftMessageId }) => {
    const cleanupRef = useRef<UploadCleanup | null>(null)
    const isOpenFormSendingRef = useRef(false)
    const [pendingCloseSaveCount, setPendingCloseSaveCount] = useState(0)

    const sendMutation = useSendMail()
    const { data: accounts = [] } = useQuery(mailboxAccountsQueryOptions())
    const isCloseSavePending = pendingCloseSaveCount > 0
    const {
        data: draftDetail,
        isFetchedAfterMount,
        isError: isDraftError,
        isFetching: isDraftFetching,
        refetch: refetchDraft,
    } = useQuery({ ...mailboxDraftQueryOptions(draftMessageId), enabled: draftMessageId !== undefined && !isCloseSavePending })
    const resolveSignatureHtml = (accountId: number) => buildSignatureHtml(accounts.find((account) => account.id === accountId)?.signature)
    const autosave = useDraftAutosave({ open, initialDraftId: draftMessageId ?? null, resolveSignatureHtml })
    const t = useTranslations('mail')
    const tc = useTranslations('common')
    const isCompact = useIsCompact()

    const isResuming = draftMessageId !== undefined
    const isDraftLoadFailed = isResuming && !isCloseSavePending && isDraftError && !draftDetail
    const isDraftLoading = isResuming && (isCloseSavePending || !draftDetail || !isFetchedAfterMount)
    const signatureHtml = isResuming ? '' : resolveSignatureHtml(defaultAccountId)
    const resolvedAccountId = draftDetail?.accountId ?? defaultAccountId

    const draftValues = draftDetail
        ? {
              to: draftDetail.toAddresses,
              cc: draftDetail.ccAddresses,
              bcc: draftDetail.bccAddresses,
              subject: draftDetail.subject ?? '',
              body: draftDetail.bodyHtml ?? '',
          }
        : undefined
    const newMessageValues = signatureHtml ? { body: signatureHtml } : undefined
    const initialValues = isResuming ? draftValues : newMessageValues

    const handleCleanup = (fn: UploadCleanup) => {
        cleanupRef.current = fn
    }

    const saveDraftOnClose = async (cleanUpUploads: UploadCleanup | null) => {
        const hasDraft = autosave.bindHasDraft()
        setPendingCloseSaveCount((count) => count + 1)
        const isSaved = await autosave.flush()
        setPendingCloseSaveCount((count) => count - 1)
        cleanUpUploads?.({ hasDraft: hasDraft() })
        if (!isSaved) toast.error(t('draftSaveFailedOnClose'))
    }

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen) {
            void saveDraftOnClose(isOpenFormSendingRef.current ? null : cleanupRef.current)
            cleanupRef.current = null
            isOpenFormSendingRef.current = false
        }
        onOpenChange(nextOpen)
    }

    const handleSubmit = (params: SendMailParams) => {
        const deleteDraftAfterSend = autosave.bindDeleteAfterSend()
        isOpenFormSendingRef.current = true
        sendMutation.mutate(params, {
            onSuccess: () => {
                toast.success(t('messageSent'))
                void deleteDraftAfterSend()
                if (!isOpenFormSendingRef.current) return
                isOpenFormSendingRef.current = false
                cleanupRef.current = null
                onOpenChange(false)
            },
            onError: () => {
                isOpenFormSendingRef.current = false
            },
        })
    }

    const focusFirstFormField = (event: Event) => {
        if (!(event.currentTarget instanceof Element)) return
        const firstField = event.currentTarget.querySelector(FIRST_FORM_FIELD_SELECTOR)
        if (!(firstField instanceof HTMLElement)) return
        event.preventDefault()
        firstField.focus()
    }

    const renderBody = () => {
        if (isDraftLoadFailed) {
            return <MailLoadError title={t('draftLoadError')} onRetry={() => refetchDraft()} isRetrying={isDraftFetching} />
        }
        if (isDraftLoading) return <ComposeSkeleton className='min-h-0 flex-1' />
        return (
            <ComposeForm
                key={draftMessageId ?? 'new'}
                className='min-h-0 flex-1'
                accounts={accounts}
                defaultAccountId={resolvedAccountId}
                defaultValues={initialValues}
                draftStatus={autosave.status}
                onDraftValuesChange={autosave.notifyChange}
                isSubmitting={sendMutation.isPending}
                onCleanup={handleCleanup}
                resolveSignatureHtml={isResuming ? undefined : resolveSignatureHtml}
                onSubmit={handleSubmit}
            />
        )
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent
                hasCloseButton={false}
                onOpenAutoFocus={focusFirstFormField}
                className={isCompact ? COMPACT_CONTENT_CLASS_NAME : DESKTOP_CONTENT_CLASS_NAME}>
                <DialogHeader className='h-sub-bar shrink-0 flex-row items-stretch gap-0 p-0 ps-4'>
                    <DialogTitle className='min-w-0 flex-1 self-center truncate leading-normal'>
                        {isResuming ? t('editDraft') : t('newMessage')}
                    </DialogTitle>
                    <DialogDescription className='sr-only'>{t('composeDescription')}</DialogDescription>
                    <DialogClose asChild>
                        <Button type='button' variant='ghost' size='bar-icon' aria-label={tc('close')} className='border-s border-border'>
                            <X aria-hidden='true' />
                        </Button>
                    </DialogClose>
                </DialogHeader>
                {renderBody()}
            </DialogContent>
        </Dialog>
    )
}
