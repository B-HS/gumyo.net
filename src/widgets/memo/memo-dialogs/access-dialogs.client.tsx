'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Textarea } from '@sharpening/core/components/textarea'
import { accessQueryOptions } from '@entities/memo/access/access.query'
import type { GrantedRole, ReceivedInvite } from '@entities/memo/access/access.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useAccessCommands } from '@features/memo/access/use-access-commands'
import { useAccessText } from '@features/memo/access/use-access-text'
import { useMe } from '@features/memo/database/use-me'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { openHref } from '@features/memo/memo-link/open-href'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { APP_PATH, REQUEST_MESSAGE_MAX_LENGTH } from '@shared/memo/constants/site'
import { forgetInviteToken } from '@shared/memo/lib/invite-address'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type AccessDialogProps = { onOpenChange: (isOpen: boolean) => void }

const LISTED_NAMES = 3

/** Lets the user into a page that somebody has invited them to by a link. */
export const AcceptLinkDialog: FC<AccessDialogProps & { token: string | null }> = ({ token, onOpenChange }) => {
    const t = useTranslations('memo')
    const { acceptInvite } = useAccessCommands()

    const handleConfirm = async () => {
        if (token === null) return false
        const accepted = await acceptInvite({ token })
        if (accepted === null) return false
        forgetInviteToken()
        openHref(createPageHref(accepted.pageId, { type: 'shared' }), 'replaceState')
        return true
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) forgetInviteToken()
        onOpenChange(isOpen)
    }

    return (
        <ConfirmDialog
            open
            isDestructive={false}
            title={t('share.acceptTitle')}
            description={t(token === null ? 'share.acceptBroken' : 'share.acceptDescription')}
            cancelLabel={t('cancel')}
            confirmLabel={t('share.accept')}
            isConfirmDisabled={token === null}
            onConfirm={handleConfirm}
            onOpenChange={handleOpenChange}
        />
    )
}

/** The same for an invite that was sent to the user. */
export const AcceptInviteDialog: FC<AccessDialogProps & { invite: ReceivedInvite }> = ({ invite, onOpenChange }) => {
    const t = useTranslations('memo')
    const { acceptInvite } = useAccessCommands()
    const { describeRole } = useAccessText()

    const handleConfirm = async () => {
        const accepted = await acceptInvite({ id: invite.id })
        if (accepted === null) return false
        openHref(createPageHref(accepted.pageId, { type: 'shared' }))
        return true
    }

    return (
        <ConfirmDialog
            open
            isDestructive={false}
            title={t('share.acceptTitle')}
            description={`${t('share.invitedBy', { name: invite.from.name, title: invite.title || t('nameless') })} ${describeRole(invite.role)}. ${t('share.acceptDescription')}`}
            cancelLabel={t('cancel')}
            confirmLabel={t('share.accept')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}

/** Gives up a page of somebody else. Its owner keeps it. */
export const LeavePageDialog: FC<AccessDialogProps & { page: MemoPage }> = ({ page, onOpenChange }) => {
    const t = useTranslations('memo')
    const me = useMe()
    const { leave } = useAccessCommands()
    const getName = usePageName()

    const handleConfirm = async () => {
        if (me === null || (await leave(page.id, me)) === null) return false
        toast.success(t('share.left'))
        openHref(APP_PATH, 'replaceState')
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('share.leaveTitle', { name: getName(page) })}
            description={t('share.leaveDescription')}
            cancelLabel={t('cancel')}
            confirmLabel={t('share.leave')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}

/** Says who will see a page before it goes into a folder that others see. */
export const MoveIntoSharedDialog: FC<AccessDialogProps & { pages: readonly MemoPage[]; folder: MemoPage }> = ({ pages, folder, onOpenChange }) => {
    const t = useTranslations('memo')
    const { moveMany } = useMemoCommands()
    const getName = usePageName()
    const { data, isPending } = useQuery(accessQueryOptions(folder.id))

    const names = data?.members.filter(({ role }) => role !== 'none').map(({ name }) => name) ?? []
    const describePeople = () => {
        if (names.length === 0) return t('share.moveSomebody', { folder: getName(folder) })
        const listed = names.slice(0, LISTED_NAMES).join(', ')
        return names.length > LISTED_NAMES
            ? t('share.moveMany', { folder: getName(folder), names: listed, count: names.length - LISTED_NAMES })
            : t('share.moveNames', { folder: getName(folder), names: listed })
    }

    return (
        <ConfirmDialog
            open
            isDestructive={false}
            title={t('share.moveTitle')}
            description={describePeople()}
            cancelLabel={t('cancel')}
            confirmLabel={t('move')}
            isConfirmDisabled={isPending}
            onConfirm={() => moveMany(pages, folder.id)}
            onOpenChange={onOpenChange}
        />
    )
}

type RequestFormProps = {
    fieldRef: RefObject<HTMLTextAreaElement | null>
    isPending: boolean
    onSubmit: (request: { role: GrantedRole; message?: string }) => void
}

const RequestForm: FC<RequestFormProps> = ({ fieldRef, isPending, onSubmit }) => {
    const id = useId()
    const [role, setRole] = useState<GrantedRole>('viewer')
    const [message, setMessage] = useState('')

    const t = useTranslations('memo')
    const { listRoleOptions } = useAccessText()

    return (
        <DialogForm
            submitLabel={t('share.requestSubmit')}
            cancelLabel={t('cancel')}
            isPending={isPending}
            canSubmit
            onSubmit={() => onSubmit({ role, message: message.trim() || undefined })}>
            <ScrollFrame contentClassName='flex flex-col gap-3 p-4'>
                <FormField label={t('share.requestRole')} htmlFor={`${id}-role`}>
                    <OptionSelect id={`${id}-role`} options={listRoleOptions({ kind: 'page' })} value={role} onValueChange={setRole} />
                </FormField>
                <FormField label={t('share.requestMessage')} htmlFor={`${id}-message`}>
                    <Textarea
                        ref={fieldRef}
                        id={`${id}-message`}
                        rows={3}
                        maxLength={REQUEST_MESSAGE_MAX_LENGTH}
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                    />
                </FormField>
            </ScrollFrame>
        </DialogForm>
    )
}

/** Asks whoever manages a page to let the user in. Nothing tells whether there is such a page. */
export const RequestAccessDialog: FC<AccessDialogProps & { pageId: string }> = ({ pageId, onOpenChange }) => {
    const fieldRef = useRef<HTMLTextAreaElement>(null)
    const t = useTranslations('memo')
    const { requestAccess } = useAccessCommands()

    const handleSubmit = async (request: { role: GrantedRole; message?: string }) => {
        if ((await requestAccess(pageId, request)) === null) return false
        toast.success(t('share.requested'))
        return true
    }

    return (
        <SubmitDialog
            slot='request-access-dialog'
            open
            title={t('share.request')}
            description={t('share.requestDescription')}
            initialFocusRef={fieldRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <RequestForm fieldRef={fieldRef} isPending={isPending} onSubmit={(request) => submit(handleSubmit(request))} />
            )}
        </SubmitDialog>
    )
}
