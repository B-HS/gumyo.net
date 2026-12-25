'use client'

import { type FC, useRef, useState } from 'react'
import { getAiErrorMessage, useConnectAiProvider } from '@entities/ai/ai.query'
import type { AiConnectInput, AiProvider, AiProviderName } from '@entities/ai/ai.type'
import { AI_PROVIDER_LABEL } from '@features/gumyo/ai-connection/ai-provider-label.constant'
import { SubmitDialog, type SubmitDialogProps } from '@shared/ui/submit-dialog'
import type { AiConnectMethod } from '@widgets/gumyo/ai-connection/ai-connect-form.schema'
import { AiConnectForm } from '@widgets/gumyo/ai-connection/ai-connect-form.client'

type AiConnectDialogProps = Pick<SubmitDialogProps, 'open' | 'onOpenChange' | 'onCloseAutoFocus'> & {
    provider: AiProviderName
    /** Connection whose credentials are replaced. Leave it out for a provider that is not connected. */
    connection?: AiProvider
    onConnected: () => Promise<unknown>
}

const OAUTH_AUTH_TYPE = 'oauth'

const getInitialMethod = (provider: AiProviderName, connection: AiProvider | undefined): AiConnectMethod => {
    if (provider !== 'codex') return 'apikey'
    return connection?.authType === OAUTH_AUTH_TYPE ? 'oauth' : 'token'
}

/** Asks for the credentials of a provider. A refusal is shown in the form, which keeps what was typed. */
export const AiConnectDialog: FC<AiConnectDialogProps> = ({ provider, connection, onConnected, onOpenChange, ...props }) => {
    const firstInputRef = useRef<HTMLInputElement>(null)

    const [error, setError] = useState<string>()

    const { connect } = useConnectAiProvider()

    const label = AI_PROVIDER_LABEL[provider]

    const handleOpenChange = (open: boolean) => {
        setError(undefined)
        onOpenChange(open)
    }

    const request = async (input: AiConnectInput) => {
        setError(undefined)
        try {
            await connect(input)
        } catch (cause) {
            setError(getAiErrorMessage(cause))
            return false
        }

        await onConnected()
        return true
    }

    return (
        <SubmitDialog
            {...props}
            slot='ai-connect-dialog'
            title={connection ? `${label} 다시 연결` : `${label} 연결`}
            description={
                connection
                    ? '저장된 자격증명이 새로 넣은 값으로 바뀝니다. 저장하기 전에 제공자에게 확인합니다.'
                    : '저장하기 전에 제공자에게 확인합니다. 몇 초 걸릴 수 있습니다.'
            }
            initialFocusRef={firstInputRef}
            onOpenChange={handleOpenChange}>
            {({ isPending, submit }) => (
                <AiConnectForm
                    provider={provider}
                    initialMethod={getInitialMethod(provider, connection)}
                    firstInputRef={firstInputRef}
                    error={error}
                    isPending={isPending}
                    onSubmit={(input) => submit(request(input))}
                />
            )}
        </SubmitDialog>
    )
}
