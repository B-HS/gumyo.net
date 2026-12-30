'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import type { AiKeyProviderName, AiProvider } from '@entities/ai/ai.type'
import type { Ask } from '@entities/memo/ask/ask.schema'
import { listLocalModels, LOCAL_ADDRESS_EXAMPLE, LOCAL_MODEL_KEY, readLocalModel, toLocalAddress } from '@entities/memo/ask/local-model'
import { AI_NAME } from '@features/memo/ask/ai-choice'
import { useAiCommands } from '@features/memo/ask/use-ai-commands'
import { useAskCommands } from '@features/memo/ask/use-ask-commands'
import { useAskError } from '@features/memo/ask/use-ask-error'
import { openHref } from '@features/memo/memo-link/open-href'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { readStoredValue, removeStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { ASK_PATH, ASK_TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { PasswordInput } from '@shared/ui/password-input'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type DialogProps = { onOpenChange: (isOpen: boolean) => void }

type FormProps = { firstRef: RefObject<HTMLInputElement | null>; isPending: boolean; onSubmit: (request: Promise<boolean>) => void }

const KEY_MAX_LENGTH = 512
const ADDRESS_MAX_LENGTH = 200

const ConnectForm: FC<FormProps & { provider: AiKeyProviderName }> = ({ provider, firstRef, isPending, onSubmit }) => {
    const id = useId()
    const [apiKey, setApiKey] = useState('')
    const [error, setError] = useState<string | null>(null)

    const t = useTranslations('memo')
    const { connect } = useAiCommands()
    const getError = useAskError()

    const submit = async () => {
        setError(null)
        try {
            await connect(provider, apiKey.trim())
            return true
        } catch (cause) {
            setError(getError(cause))
            return false
        }
    }

    return (
        <DialogForm
            submitLabel={t('aiConnect')}
            cancelLabel={t('cancel')}
            canSubmit={apiKey.trim() !== ''}
            isPending={isPending}
            onSubmit={() => onSubmit(submit())}>
            <div className='p-4'>
                <FormField label={t('aiKey')} htmlFor={id} hint={t('aiKeyHint')} error={error ?? undefined}>
                    <PasswordInput
                        ref={firstRef}
                        id={id}
                        autoComplete='off'
                        spellCheck={false}
                        maxLength={KEY_MAX_LENGTH}
                        value={apiKey}
                        aria-invalid={error !== null || undefined}
                        aria-describedby={error === null ? `${id}-hint` : `${id}-error`}
                        showLabel={t('aiKeyShow')}
                        hideLabel={t('aiKeyHide')}
                        onChange={(event) => setApiKey(event.target.value)}
                        className='font-mono'
                    />
                </FormField>
            </div>
        </DialogForm>
    )
}

/** Gives the hub a key for an AI, or another one in its place. */
export const ConnectAiDialog: FC<DialogProps & { provider: AiKeyProviderName }> = ({ provider, onOpenChange }) => {
    const firstRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo')

    return (
        <SubmitDialog
            slot='connect-ai-dialog'
            open
            title={t('aiConnectName', { name: AI_NAME[provider] })}
            description={t('aiConnectDescription')}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <ConnectForm provider={provider} firstRef={firstRef} isPending={isPending} onSubmit={submit} />}
        </SubmitDialog>
    )
}

const LocalForm: FC<FormProps> = ({ firstRef, isPending, onSubmit }) => {
    const id = useId()
    const [stored] = useState(() => readLocalModel(readStoredValue(LOCAL_MODEL_KEY)))
    const [address, setAddress] = useState(stored?.address ?? LOCAL_ADDRESS_EXAMPLE)
    const [key, setKey] = useState(stored?.key ?? '')
    const [models, setModels] = useState<readonly string[]>(stored === null ? [] : [stored.modelId])
    const [modelId, setModelId] = useState(stored?.modelId ?? '')
    const [isChecking, setIsChecking] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const t = useTranslations('memo')
    const getError = useAskError()

    const localAddress = toLocalAddress(address)

    const change = (task: () => void) => {
        task()
        setModels([])
        setModelId('')
        setError(null)
    }

    const handleCheck = async () => {
        if (localAddress === null) {
            setError(t('aiLocalAddressRefused'))
            return
        }
        setIsChecking(true)
        setError(null)
        try {
            const found = await listLocalModels({ address: localAddress, key: key.trim() })
            setModels(found)
            setModelId(found.includes(modelId) ? modelId : (found[0] ?? ''))
            if (found.length === 0) setError(t('aiLocalNoModels'))
        } catch (cause) {
            setError(getError(cause))
        } finally {
            setIsChecking(false)
        }
    }

    const submit = async () => {
        writeStoredValue(LOCAL_MODEL_KEY, JSON.stringify({ address: localAddress, key: key.trim(), modelId }))
        return true
    }

    const handleRemove = async () => {
        removeStoredValue(LOCAL_MODEL_KEY)
        return true
    }

    return (
        <DialogForm
            submitLabel={t('aiLocalSubmit')}
            cancelLabel={t('cancel')}
            canSubmit={localAddress !== null && modelId !== ''}
            isPending={isPending}
            onSubmit={() => onSubmit(submit())}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                <FormField label={t('aiLocalAddress')} htmlFor={`${id}-address`} hint={t('aiLocalAddressHint')} error={error ?? undefined}>
                    <Input
                        ref={firstRef}
                        id={`${id}-address`}
                        inputMode='url'
                        autoComplete='off'
                        autoCapitalize='none'
                        spellCheck={false}
                        maxLength={ADDRESS_MAX_LENGTH}
                        value={address}
                        aria-invalid={error !== null || undefined}
                        aria-describedby={error === null ? `${id}-address-hint` : `${id}-address-error`}
                        onChange={(event) => change(() => setAddress(event.target.value))}
                        className='font-mono'
                    />
                </FormField>
                <FormField label={t('aiKey')} htmlFor={`${id}-key`} labelAside={t('optional')}>
                    <PasswordInput
                        id={`${id}-key`}
                        autoComplete='off'
                        spellCheck={false}
                        maxLength={KEY_MAX_LENGTH}
                        value={key}
                        showLabel={t('aiKeyShow')}
                        hideLabel={t('aiKeyHide')}
                        onChange={(event) => change(() => setKey(event.target.value))}
                        className='font-mono'
                    />
                </FormField>
                <div className='flex flex-wrap gap-2'>
                    <BusyButton variant='outline' isBusy={isChecking} busyLabel={t('aiLocalChecking')} onClick={() => void handleCheck()}>
                        {t('aiLocalCheck')}
                    </BusyButton>
                    {stored === null ? null : (
                        <Button type='button' variant='ghost' size='sm' onClick={() => onSubmit(handleRemove())}>
                            {t('aiLocalRemove')}
                        </Button>
                    )}
                </div>
                {models.length === 0 ? null : (
                    <FormField label={t('askModel')} htmlFor={`${id}-model`}>
                        <OptionSelect
                            id={`${id}-model`}
                            options={models.map((value) => ({ value, label: value }))}
                            value={modelId}
                            onValueChange={setModelId}
                        />
                    </FormField>
                )}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Lets a model on this computer answer. Its address and key stay in this browser. */
export const LocalAiDialog: FC<DialogProps> = ({ onOpenChange }) => {
    const firstRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo')

    return (
        <SubmitDialog
            slot='local-ai-dialog'
            open
            title={t('aiLocal')}
            description={t('aiLocalDescription')}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <LocalForm firstRef={firstRef} isPending={isPending} onSubmit={submit} />}
        </SubmitDialog>
    )
}

export const DisconnectAiDialog: FC<DialogProps & { connection: AiProvider }> = ({ connection, onOpenChange }) => {
    const t = useTranslations('memo')
    const { disconnect } = useAiCommands()

    return (
        <ConfirmDialog
            open
            title={t('aiDisconnectTitle', { name: AI_NAME[connection.provider] })}
            description={t('aiDisconnectDescription')}
            cancelLabel={t('cancel')}
            confirmLabel={t('aiDisconnect')}
            onConfirm={() => disconnect(connection)}
            onOpenChange={onOpenChange}
        />
    )
}

/** Asks before the memos go to the index server, or before what it has made is deleted. */
export const IndexDialog: FC<DialogProps & { isStart: boolean }> = ({ isStart, onOpenChange }) => {
    const t = useTranslations('memo')
    const { chooseIndexer } = useAiCommands()

    return (
        <ConfirmDialog
            open
            title={t(isStart ? 'indexStartTitle' : 'indexStopTitle')}
            description={t(isStart ? 'indexStartDescription' : 'indexStopDescription')}
            cancelLabel={t('cancel')}
            confirmLabel={t(isStart ? 'indexStart' : 'indexStop')}
            isDestructive={!isStart}
            onConfirm={() => chooseIndexer(isStart ? 'server' : null)}
            onOpenChange={onOpenChange}
        />
    )
}

export const RenameAskDialog: FC<DialogProps & { ask: Ask }> = ({ ask, onOpenChange }) => {
    const t = useTranslations('memo')
    const { rename } = useAskCommands()

    return (
        <NameDialog
            open
            title={t('askRename')}
            label={t('askName')}
            initialName={ask.title ?? ''}
            maxLength={ASK_TITLE_MAX_LENGTH}
            shouldSelectText
            submitLabel={t('renameSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={(name) => rename(ask.id, name)}
            onOpenChange={onOpenChange}
        />
    )
}

export const RemoveAskDialog: FC<DialogProps & { ask: Ask; isOpen: boolean }> = ({ ask, isOpen, onOpenChange }) => {
    const t = useTranslations('memo')
    const { remove } = useAskCommands()

    const handleConfirm = async () => {
        if (!(await remove(ask.id))) return false
        if (isOpen) openHref(ASK_PATH, 'replaceState')
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('askRemove')}
            description={t('askRemoveDescription', { name: ask.title ?? t('askUntitled') })}
            cancelLabel={t('cancel')}
            confirmLabel={t('remove')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}
