'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Ellipsis, Pause, Pencil, Play, PlugZap, RefreshCw, Trash2, TriangleAlert } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { useDeleteAiProvider, useRefreshAiModels, useUpdateAiProvider } from '@entities/ai/ai.query'
import { aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { AI_PROVIDER_NAMES, type AiProvider, type AiProviderName } from '@entities/ai/ai.type'
import { myOverviewQueryOptions } from '@entities/gumyo/my-overview/my-overview.query'
import { AiConnectionStatusBadge } from '@features/gumyo/ai-connection/ai-connection-status-badge'
import { AI_PROVIDER_LABEL } from '@features/gumyo/ai-connection/ai-provider-label.constant'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ActionAlert } from '@shared/ui/action-alert'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { Timestamp } from '@shared/ui/timestamp'
import { AiConnectDialog } from '@widgets/gumyo/ai-connection/ai-connect-dialog.client'
import { AiModelSummary } from '@widgets/gumyo/ai-connection/ai-model-summary.client'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'

type ProviderRow = { provider: AiProviderName; connection?: AiProvider }
type DialogTarget = { provider: AiProviderName; action: 'connect' | 'rename' | 'delete' }

const PATHNAME = '/manage/connections/ai'
const NAME_MAX_LENGTH = 100
const MUTED_CLASS_NAME = 'text-2xs text-muted-foreground'
const AUTH_TYPE_LABEL = new Map([
    ['apikey', 'API 키'],
    ['token', '토큰 하나'],
    ['oauth', '토큰 세 개'],
])

const needsReauth = ({ status, statusDetail }: AiProvider) => status === 'reauth_required' || (status === 'disabled' && statusDetail !== null)

const getOwnName = ({ provider, displayName }: AiProvider) => (displayName === provider ? '' : displayName)

export const AiConnectionPanel: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [target, setTarget] = useState<DialogTarget>({ provider: 'codex', action: 'connect' })
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    const queryClient = useQueryClient()
    const { data: connections, isError, refetch } = useQuery(aiProvidersQueryOptions())
    const { data: overview } = useQuery(myOverviewQueryOptions())
    const { mutate: updateConnection, mutateAsync: updateConnectionAsync, isPending: isUpdating } = useUpdateAiProvider()
    const { mutateAsync: deleteConnection } = useDeleteAiProvider()
    const { mutateAsync: refreshModels, isPending: isRefreshing, variables: refreshedProvider } = useRefreshAiModels()

    const isBlocked = overview?.services.ai.isConfigured === false
    const rows =
        connections && AI_PROVIDER_NAMES.map((provider) => ({ provider, connection: connections.find((item) => item.provider === provider) }))
    const targetConnection = connections?.find(({ provider }) => provider === target.provider)
    const targetLabel = AI_PROVIDER_LABEL[target.provider]

    const isOpen = (action: DialogTarget['action']) => isDialogOpen && target.action === action

    const handleAsk = (nextTarget: DialogTarget) => {
        setTarget(nextTarget)
        setIsDialogOpen(true)
    }

    const refreshOverview = () => queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.MY_OVERVIEW.ALL })

    const handleRefreshModels = async (provider: AiProviderName) => {
        try {
            await refreshModels(provider)
            toast.success('모델 목록을 갱신했습니다.')
        } catch {
            return
        } finally {
            await Promise.all([queryClient.invalidateQueries({ queryKey: aiProvidersQueryOptions().queryKey }), refreshOverview()])
        }
    }

    const handleRename = async (displayName: string) => {
        if (targetConnection === undefined || displayName === targetConnection.displayName) return true

        try {
            await updateConnectionAsync({ id: targetConnection.id, displayName })
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleDelete = async () => {
        if (targetConnection === undefined) return true

        try {
            await deleteConnection(targetConnection.id)
            return true
        } catch (error) {
            return isMissing(error)
        } finally {
            void refreshOverview()
        }
    }

    const handleCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-provider-action='${target.provider}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const createMenuItems = (connection: AiProvider): ActionMenuItem[] => {
        const { id, provider, status } = connection

        return [
            { key: 'rename', label: '이름 바꾸기', icon: <Pencil />, onSelect: () => handleAsk({ provider, action: 'rename' }) },
            {
                key: 'reconnect',
                label: '다시 연결',
                icon: <PlugZap />,
                isDisabled: isBlocked,
                onSelect: () => handleAsk({ provider, action: 'connect' }),
            },
            ...(status === 'active'
                ? [
                      {
                          key: 'refresh',
                          label: '모델 목록 갱신',
                          icon: <RefreshCw />,
                          isDisabled: isBlocked || isRefreshing,
                          onSelect: () => void handleRefreshModels(provider),
                      },
                      {
                          key: 'disable',
                          label: '사용 중지',
                          icon: <Pause />,
                          isDisabled: isUpdating,
                          onSelect: () => updateConnection({ id, status: 'disabled' }, { onSettled: refreshOverview }),
                      },
                  ]
                : []),
            ...(status === 'disabled' && !needsReauth(connection)
                ? [
                      {
                          key: 'resume',
                          label: '재개',
                          icon: <Play />,
                          isDisabled: isUpdating,
                          onSelect: () => updateConnection({ id, status: 'active' }, { onSettled: refreshOverview }),
                      },
                  ]
                : []),
            {
                key: 'delete',
                label: '삭제',
                icon: <Trash2 />,
                isDestructive: true,
                onSelect: () => handleAsk({ provider, action: 'delete' }),
            },
        ]
    }

    const columns: readonly ResourceTableColumn<ProviderRow>[] = [
        {
            key: 'provider',
            label: '제공자',
            isPriority: true,
            render: ({ provider }) => <span className='font-medium'>{AI_PROVIDER_LABEL[provider]}</span>,
        },
        {
            key: 'status',
            label: '상태',
            isPriority: true,
            render: ({ connection }) => <AiConnectionStatusBadge status={connection?.status ?? null} />,
        },
        {
            key: 'displayName',
            label: '이름',
            render: ({ connection }) =>
                connection ? (
                    <span title={getOwnName(connection)} className='block max-w-56 truncate leading-normal'>
                        {getOwnName(connection)}
                    </span>
                ) : null,
        },
        {
            key: 'authType',
            label: '인증 방식',
            render: ({ connection }) => (connection ? (AUTH_TYPE_LABEL.get(connection.authType) ?? connection.authType) : null),
        },
        {
            key: 'lastUsedAt',
            label: '마지막 사용',
            render: ({ connection }) => {
                if (connection === undefined) return null
                return connection.lastUsedAt ? <Timestamp value={connection.lastUsedAt} /> : <span className={MUTED_CLASS_NAME}>사용 안 함</span>
            },
        },
        {
            key: 'models',
            label: '모델과 갱신 시각',
            render: ({ provider, connection }) =>
                connection ? <AiModelSummary connection={connection} isRefreshing={isRefreshing && refreshedProvider === provider} /> : null,
        },
        {
            key: 'action',
            label: '메뉴',
            isPriority: true,
            align: 'end',
            className: 'w-20',
            render: ({ provider, connection }) =>
                connection ? (
                    <ActionMenu
                        items={createMenuItems(connection)}
                        trigger={
                            <Button
                                variant='ghost'
                                size='bar-icon'
                                aria-label={`${AI_PROVIDER_LABEL[provider]} 메뉴`}
                                data-provider-action={provider}
                                className='-me-3.5 w-10 text-muted-foreground hover:text-foreground'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                    />
                ) : (
                    <Button
                        variant='outline'
                        size='xs'
                        aria-label={`${AI_PROVIDER_LABEL[provider]} 연결`}
                        data-provider-action={provider}
                        disabled={isBlocked}
                        onClick={() => handleAsk({ provider, action: 'connect' })}>
                        연결
                    </Button>
                ),
        },
    ]

    return (
        <>
            <ConsolePage title='AI 연결'>
                <div ref={contentRef} className='flex grow flex-col'>
                    {isBlocked ? (
                        <div className='border-b border-border p-3.5'>
                            <ActionAlert
                                variant='warning'
                                icon={<TriangleAlert />}
                                title='AI 기능이 아직 설정되지 않았습니다'
                                description='설정이 끝나야 연결할 수 있습니다. 관리자에게 문의하세요.'
                            />
                        </div>
                    ) : null}
                    {connections?.filter(needsReauth).map(({ id, provider, statusDetail }) => (
                        <div key={id} className='border-b border-border p-3.5'>
                            <ActionAlert
                                variant='warning'
                                icon={<TriangleAlert />}
                                title={`${AI_PROVIDER_LABEL[provider]} 다시 로그인 필요`}
                                description={<span className='wrap-anywhere'>{statusDetail || '제공자가 저장된 자격증명을 더 받지 않습니다.'}</span>}
                                actions={
                                    <Button
                                        variant='outline'
                                        size='sm'
                                        disabled={isBlocked}
                                        onClick={() => handleAsk({ provider, action: 'connect' })}>
                                        다시 연결
                                    </Button>
                                }
                            />
                        </div>
                    ))}
                    <ResourceTable
                        pathname={PATHNAME}
                        query={{}}
                        label='AI 연결 목록'
                        columns={columns}
                        rows={rows}
                        getRowId={({ provider }) => provider}
                        getRowName={({ provider }) => AI_PROVIDER_LABEL[provider]}
                        empty={{ title: 'AI 연결이 없습니다', icon: <Bot /> }}
                        hasFailed={isError}
                        skeletonRowCount={AI_PROVIDER_NAMES.length}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <AiConnectDialog
                open={isOpen('connect')}
                provider={target.provider}
                connection={targetConnection}
                onConnected={refreshOverview}
                onOpenChange={setIsDialogOpen}
                onCloseAutoFocus={handleCloseFocus}
            />
            <NameDialog
                open={isOpen('rename')}
                title={`${targetLabel} 연결 이름 바꾸기`}
                label='이름'
                initialName={targetConnection && getOwnName(targetConnection)}
                maxLength={NAME_MAX_LENGTH}
                shouldSelectText
                submitLabel='이름 바꾸기'
                cancelLabel='취소'
                onSubmit={handleRename}
                onOpenChange={setIsDialogOpen}
                onCloseAutoFocus={handleCloseFocus}
            />
            <ConfirmDialog
                open={isOpen('delete')}
                title={`${targetLabel} 연결을 삭제할까요?`}
                description='대화는 남지만 이어서 쓸 수 없습니다.'
                cancelLabel='취소'
                confirmLabel='삭제'
                onConfirm={handleDelete}
                onOpenChange={setIsDialogOpen}
                onCloseAutoFocus={handleCloseFocus}
            />
        </>
    )
}
