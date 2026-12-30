'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Input } from '@sharpening/core/components/input'
import { createFolderRows, groupFoldersByParent, listWayUp } from '@entities/memo/page/page-tree'
import { isWebhookAddress } from '@entities/memo/webhook/webhook'
import { type Webhook, WEBHOOK_EVENTS } from '@entities/memo/webhook/webhook.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useEventName } from '@features/memo/webhook/use-event-name'
import { useWebhookCommands } from '@features/memo/webhook/use-webhook-commands'
import { copyText } from '@shared/lib/copy-text'
import { WEBHOOKS_PATH } from '@shared/memo/constants/site'
import { createWebhookHref } from '@shared/memo/lib/memo-route'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type DialogProps = { onOpenChange: (isOpen: boolean) => void }

type WebhookFormProps = {
    webhook: Webhook | null
    nameRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (request: Promise<boolean>) => void
    onSecret: (secret: string) => void
}

const NAME_MAX_LENGTH = 100
const URL_MAX_LENGTH = 2048
const EVERYWHERE = 'all'
const FIRST_EVENTS: readonly string[] = ['page.created', 'page.updated', 'page.trashed']

/** Shows a secret that nobody can read again. It asks before it closes when the user has not copied it. */
export const WebhookSecretDialog: FC<DialogProps & { secret: string }> = ({ secret, onOpenChange }) => {
    const [isCopied, setIsCopied] = useState(false)
    const [isAsking, setIsAsking] = useState(false)

    const t = useTranslations('memo')

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen && !isCopied && !isAsking) setIsAsking(true)
        else onOpenChange(isOpen)
    }

    const handleCopy = async () => {
        if (await copyText(secret, { success: t('webhookSecretCopied'), error: t('webhookSecretCopyFailed') })) setIsCopied(true)
    }

    return (
        <Dialog open onOpenChange={handleOpenChange}>
            <DialogContent data-slot='webhook-secret'>
                <DialogHeader>
                    <DialogTitle>{t('webhookSecret')}</DialogTitle>
                    <DialogDescription>{t('webhookSecretDescription')}</DialogDescription>
                </DialogHeader>
                <div className='flex flex-col gap-2 p-4'>
                    <code
                        translate='no'
                        className='block border border-border bg-muted/40 px-2.5 py-2 font-mono text-xs leading-4 break-all select-all'>
                        {secret}
                    </code>
                    <p role='status' className='text-2xs leading-4 text-destructive empty:hidden'>
                        {isAsking && !isCopied ? t('webhookSecretNotCopied') : null}
                    </p>
                </div>
                <DialogFooter>
                    <Button type='button' variant='ghost' size='sm' onClick={() => handleOpenChange(false)}>
                        {t(isAsking && !isCopied ? 'webhookSecretCloseAnyway' : 'webhookSecretClose')}
                    </Button>
                    <Button type='button' size='sm' onClick={() => void handleCopy()}>
                        {t('webhookSecretCopy')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const WebhookForm: FC<WebhookFormProps> = ({ webhook, nameRef, isPending, onSubmit, onSecret }) => {
    const id = useId()
    const [name, setName] = useState(webhook?.name ?? '')
    const [url, setUrl] = useState(webhook?.url ?? '')
    const [events, setEvents] = useState<readonly string[]>(webhook?.events ?? FIRST_EVENTS)
    const [scope, setScope] = useState(EVERYWHERE)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { add, change } = useWebhookCommands()
    const getName = usePageName()
    const getEventName = useEventName()

    const address = url.trim()
    const isAddressWrong = address !== '' && !isWebhookAddress(address)
    const folders = createFolderRows(groupFoldersByParent(pages), () => true).map(({ folder }) => ({
        value: folder.id,
        label: listWayUp(pages, folder.id).toReversed().map(getName).join(' / '),
    }))

    const submit = async () => {
        const changes = { name: name.trim(), url: address, events: [...events] }
        if (webhook !== null) return (await change(webhook.id, changes)) !== null

        const added = await add({ ...changes, pageId: scope === EVERYWHERE ? null : scope })
        if (added === null) return false
        openHref(createWebhookHref(added.id))
        onSecret(added.secret)
        return false
    }

    return (
        <DialogForm
            submitLabel={t(webhook === null ? 'webhookSubmit' : 'webhookSave')}
            cancelLabel={t('cancel')}
            canSubmit={name.trim() !== '' && address !== '' && !isAddressWrong && events.length > 0}
            isPending={isPending}
            onSubmit={() => onSubmit(submit())}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                <FormField label={t('webhookName')} htmlFor={`${id}-name`}>
                    <Input
                        ref={nameRef}
                        id={`${id}-name`}
                        autoComplete='off'
                        value={name}
                        maxLength={NAME_MAX_LENGTH}
                        onChange={(event) => setName(event.target.value)}
                    />
                </FormField>
                <FormField
                    label={t('webhookUrl')}
                    htmlFor={`${id}-url`}
                    hint={t('webhookUrlHint')}
                    error={isAddressWrong ? t('webhookRefused') : undefined}>
                    <Input
                        id={`${id}-url`}
                        type='url'
                        inputMode='url'
                        autoComplete='off'
                        autoCapitalize='none'
                        spellCheck={false}
                        placeholder='https://'
                        value={url}
                        maxLength={URL_MAX_LENGTH}
                        aria-invalid={isAddressWrong}
                        aria-describedby={`${id}-url-hint`}
                        onChange={(event) => setUrl(event.target.value)}
                        className='font-mono'
                    />
                </FormField>
                <fieldset className='flex flex-col gap-2.5'>
                    <legend className='mb-2.5 text-xs leading-4 font-medium'>{t('webhookEvents')}</legend>
                    <div className='grid grid-cols-2 gap-x-3 gap-y-2.5'>
                        {WEBHOOK_EVENTS.map((event) => (
                            <CheckboxField
                                key={event}
                                label={getEventName(event)}
                                checked={events.includes(event)}
                                onCheckedChange={(isChosen) => setEvents(isChosen ? [...events, event] : events.filter((other) => other !== event))}
                            />
                        ))}
                    </div>
                </fieldset>
                {webhook === null ? (
                    <FormField label={t('webhookScope')} htmlFor={`${id}-scope`} hint={t('webhookScopeHint')}>
                        <OptionSelect
                            id={`${id}-scope`}
                            aria-describedby={`${id}-scope-hint`}
                            options={[{ value: EVERYWHERE, label: t('allMemos') }, ...folders]}
                            value={scope}
                            onValueChange={setScope}
                        />
                    </FormField>
                ) : null}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Adds a webhook or changes one. A new one shows its secret at the end. */
export const WebhookDialog: FC<DialogProps & { webhook: Webhook | null }> = ({ webhook, onOpenChange }) => {
    const nameRef = useRef<HTMLInputElement>(null)
    const [secret, setSecret] = useState<string | null>(null)
    const t = useTranslations('memo')

    if (secret !== null) return <WebhookSecretDialog secret={secret} onOpenChange={onOpenChange} />

    return (
        <SubmitDialog
            slot='webhook-dialog'
            open
            title={t(webhook === null ? 'webhookCreate' : 'webhookEdit')}
            description={t('webhookDescription')}
            initialFocusRef={nameRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <WebhookForm webhook={webhook} nameRef={nameRef} isPending={isPending} onSubmit={submit} onSecret={setSecret} />
            )}
        </SubmitDialog>
    )
}

export const RenewWebhookSecretDialog: FC<DialogProps & { webhook: Webhook }> = ({ webhook, onOpenChange }) => {
    const [secret, setSecret] = useState<string | null>(null)
    const t = useTranslations('memo')
    const { renewSecret } = useWebhookCommands()

    if (secret !== null) return <WebhookSecretDialog secret={secret} onOpenChange={onOpenChange} />

    const handleConfirm = async () => {
        const renewed = await renewSecret(webhook.id)
        if (renewed !== null) setSecret(renewed.secret)
        return false
    }

    return (
        <ConfirmDialog
            open
            title={t('webhookSecretRenew')}
            description={t('webhookSecretRenewDescription')}
            cancelLabel={t('cancel')}
            confirmLabel={t('webhookSecretRenewSubmit')}
            isDestructive={false}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}

export const RemoveWebhookDialog: FC<DialogProps & { webhook: Webhook }> = ({ webhook, onOpenChange }) => {
    const t = useTranslations('memo')
    const { remove } = useWebhookCommands()

    const handleConfirm = async () => {
        if ((await remove(webhook.id)) === null) return false
        openHref(WEBHOOKS_PATH, 'replaceState')
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('webhookRemove')}
            description={t('webhookRemoveDescription', { name: webhook.name })}
            cancelLabel={t('cancel')}
            confirmLabel={t('remove')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}
