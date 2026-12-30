'use client'

import { useQuery } from '@tanstack/react-query'
import { Ellipsis, ExternalLink, KeyRound, Pause, PencilLine, Play, Unplug } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import type { AiKeyProviderName, AiProvider, AiProviderName } from '@entities/ai/ai.type'
import { LOCAL_MODEL_KEY, readLocalModel } from '@entities/memo/ask/local-model'
import { AI_NAME } from '@features/memo/ask/ai-choice'
import { useAiCommands } from '@features/memo/ask/use-ai-commands'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { AI_CONNECTION_URL } from '@shared/constants/ai-connection-url'
import { useStoredValue } from '@shared/hooks/use-stored-value'
import { ActionMenu } from '@shared/ui/action-menu'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type AiConnectionsProps = { onDialogOpen: (dialog: MemoDialog) => void }

type RowProps = { name: string; state: string; isBad?: boolean; onConnect?: () => void; connectHref?: string; actions?: readonly MemoAction[] }

const PROVIDERS = ['anthropic', 'openai', 'codex', 'ollama'] as const satisfies readonly AiProviderName[]

const Row: FC<RowProps> = ({ name, state, isBad = false, onConnect, connectHref, actions = [] }) => {
    const t = useTranslations('memo')

    return (
        <li data-slot='ai-row' className='flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card ps-3.5 pe-2.5'>
            <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                <span className='truncate text-xs leading-normal font-medium'>{name}</span>
                <span className={cn('truncate text-2xs leading-normal', isBad ? 'text-destructive' : 'text-muted-foreground')}>{state}</span>
            </span>
            {onConnect === undefined ? null : (
                <Button type='button' size='sm' variant='outline' aria-label={t('aiConnectName', { name })} onClick={onConnect}>
                    {t('aiConnect')}
                </Button>
            )}
            {connectHref === undefined ? null : (
                <Button size='sm' variant='outline' asChild>
                    <a href={connectHref} target='_blank' rel='noopener noreferrer' aria-label={t('aiConnectName', { name })}>
                        {t('aiConnect')}
                        <ExternalLink aria-hidden='true' className='size-3 text-muted-foreground' />
                    </a>
                </Button>
            )}
            <ActionMenu
                trigger={
                    <Button type='button' size='icon-sm' variant='ghost' aria-label={t('aiMenu', { name })} className='text-muted-foreground'>
                        <Ellipsis aria-hidden='true' />
                    </Button>
                }
                items={actions}
            />
        </li>
    )
}

/** The AIs that can answer: those that the hub reaches for the user, and one on this computer. Codex takes a login, which the console asks for. */
export const AiConnections: FC<AiConnectionsProps> = ({ onDialogOpen }) => {
    const t = useTranslations('memo')
    const localModel = readLocalModel(useStoredValue(LOCAL_MODEL_KEY))
    const { setStatus } = useAiCommands()
    const { data, isError, refetch } = useQuery(aiProvidersQueryOptions())

    if (data === undefined && isError)
        return (
            <LoadError
                title={t('aiLoadFailed')}
                description={t('publishLoadFailedDescription')}
                retryLabel={t('retry')}
                onRetry={() => void refetch()}
            />
        )
    if (data === undefined) return <ListSkeleton label={t('ai')} variant='double' count={PROVIDERS.length + 1} />

    const createRenewAction = (provider: AiKeyProviderName): MemoAction => ({
        key: 'renew',
        label: t('aiRenewKey'),
        icon: <KeyRound />,
        onSelect: () => onDialogOpen({ type: 'connect-ai', provider }),
    })

    const listActions = (connection: AiProvider): readonly MemoAction[] => [
        ...(connection.provider === 'codex' ? [] : [createRenewAction(connection.provider)]),
        ...(connection.status === 'active'
            ? [{ key: 'pause', label: t('aiPause'), icon: <Pause />, onSelect: () => void setStatus(connection, 'disabled') }]
            : []),
        ...(connection.status === 'disabled'
            ? [{ key: 'resume', label: t('aiResume'), icon: <Play />, onSelect: () => void setStatus(connection, 'active') }]
            : []),
        {
            key: 'disconnect',
            label: t('aiDisconnect'),
            icon: <Unplug />,
            isDestructive: true,
            onSelect: () => onDialogOpen({ type: 'disconnect-ai', connection }),
        },
    ]

    return (
        <ul aria-label={t('ai')} className='shrink-0'>
            {PROVIDERS.map((provider) => {
                const connection = data.find((other) => other.provider === provider)
                const status = connection?.status
                const canConnect = connection === undefined || status === 'reauth_required'

                return (
                    <Row
                        key={provider}
                        name={AI_NAME[provider]}
                        state={t(status === undefined ? 'aiStatus.none' : `aiStatus.${status}`)}
                        isBad={status === 'reauth_required'}
                        onConnect={canConnect && provider !== 'codex' ? () => onDialogOpen({ type: 'connect-ai', provider }) : undefined}
                        connectHref={canConnect && provider === 'codex' ? AI_CONNECTION_URL : undefined}
                        actions={connection === undefined ? [] : listActions(connection)}
                    />
                )
            })}
            <Row
                name={t('aiLocal')}
                state={localModel === null ? t('aiLocalHint') : `${localModel.modelId} · ${localModel.address}`}
                onConnect={localModel === null ? () => onDialogOpen({ type: 'local-ai' }) : undefined}
                actions={
                    localModel === null
                        ? []
                        : [{ key: 'change', label: t('aiLocalChange'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'local-ai' }) }]
                }
            />
        </ul>
    )
}
