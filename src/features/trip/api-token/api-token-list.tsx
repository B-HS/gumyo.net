'use client'

import { useTranslations } from 'next-intl'
import { useRef, useState, type FC } from 'react'
import { useRevokeApiToken } from '@entities/trip/developer-api/token.query'
import type { ApiToken } from '@entities/trip/developer-api/token.validate'
import { ApiTokenRow } from '@features/trip/api-token/api-token-row'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { RowList } from '@shared/ui/row-list'

export type ApiTokenListProps = { userId: string; tokens: ApiToken[]; now: number }

export const ApiTokenList: FC<ApiTokenListProps> = ({ userId, tokens, now }) => {
    const listRef = useRef<HTMLDivElement>(null)
    const revokeButtonRef = useRef<HTMLButtonElement>(null)
    const [target, setTarget] = useState<ApiToken | null>(null)
    const [isAsking, setIsAsking] = useState(false)
    const t = useTranslations()
    const revokeToken = useRevokeApiToken(userId)

    const handleRevoke = (token: ApiToken, button: HTMLButtonElement) => {
        revokeButtonRef.current = button
        setTarget(token)
        setIsAsking(true)
    }

    const confirmRevoke = async () => {
        if (target) await revokeToken.mutateAsync(target.id)
    }

    const returnFocus = (event: Event) => {
        event.preventDefault()
        const button = revokeButtonRef.current
        if (button?.isConnected) button.focus()
        else listRef.current?.focus()
    }

    return (
        <div ref={listRef} tabIndex={-1} className='flex flex-col outline-none'>
            {tokens.length === 0 ? (
                <EmptyState size='section' title={t('developerApi.empty')} />
            ) : (
                <RowList label={t('developerApi.title')}>
                    {tokens.map((token) => (
                        <ApiTokenRow key={token.id} token={token} now={now} onRevoke={handleRevoke} />
                    ))}
                </RowList>
            )}
            <ConfirmDialog
                open={isAsking}
                title={t('developerApi.revokeTitle')}
                description={
                    <>
                        <strong className='block font-medium wrap-anywhere text-foreground'>{target?.label}</strong>
                        {t('developerApi.revokeConfirm')}
                    </>
                }
                cancelLabel={t('common.actions.cancel')}
                confirmLabel={t('developerApi.revoke')}
                onOpenChange={setIsAsking}
                onConfirm={confirmRevoke}
                onCloseAutoFocus={returnFocus}
            />
        </div>
    )
}
