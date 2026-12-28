'use client'

import { useQuery } from '@tanstack/react-query'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { myApiTokenChoicesQueryOptions, myApiTokensQueryOptions, useRevokeMyApiToken } from '@entities/gumyo/api-token/api-token.query'
import type { ApiToken } from '@entities/gumyo/api-token/api-token.schema'
import { ApiPermissionFacts } from '@features/gumyo/api-permission/api-permission-facts'
import { summarizeApiPermissions } from '@features/gumyo/api-permission/api-permission-label'
import { ApiTokenHint } from '@features/gumyo/api-permission/api-token-hint'
import { CredentialIssueDialog } from '@features/gumyo/credential-issue-dialog/credential-issue-dialog.client'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { QuickView } from '@features/gumyo/quick-view/quick-view'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { formatKstDateTime } from '@shared/lib/date'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { getExpiryWarningDays } from '@widgets/gumyo/key-list/key-row'
import { ApiTokenIssueForm } from '@widgets/gumyo/own-api-token-list/api-token-issue-form.client'

const ADDRESS = { pathname: '/manage/api-tokens', query: {} }

const getTokenName = ({ id, name }: Pick<ApiToken, 'id' | 'name'>) => name ?? `토큰 ${id}`

const describeRevoke = ({ lastUsedAt }: ApiToken) =>
    `${lastUsedAt === null ? '사용한 기록이 없습니다.' : `마지막 사용은 ${formatKstDateTime(lastUsedAt)}입니다.`} 폐기하면 이 토큰을 쓰는 곳에서 바로 접속할 수 없고 되돌릴 수 없습니다.`

/** Tokens of the visitor, which programs use to call the API. */
export const OwnApiTokenList: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)
    const nameRef = useRef<HTMLInputElement>(null)

    const [isIssueOpen, setIsIssueOpen] = useState(false)
    const [target, setTarget] = useState<ApiToken | null>(null)
    const [openPanel, setOpenPanel] = useState<'view' | 'revoke' | null>(null)

    const { data, dataUpdatedAt, isError, refetch } = useQuery(myApiTokensQueryOptions())
    const choices = useQuery(myApiTokenChoicesQueryOptions())
    const { mutateAsync: revoke } = useRevokeMyApiToken()

    const tokens = data?.toSorted((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)

    const handleOpen = (panel: 'view' | 'revoke', token: ApiToken) => {
        setTarget(token)
        setOpenPanel(panel)
    }

    const handleRevoke = async () => {
        if (target === null) return true

        try {
            await revoke(target.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleRevokeCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-token-revoke='${target?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const renderExpiry = ({ expiresAt }: ApiToken) => {
        if (expiresAt === null) return <span className='text-2xs text-muted-foreground'>만료 없음</span>
        const days = getExpiryWarningDays(expiresAt, dataUpdatedAt)

        return (
            <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
                <Timestamp value={expiresAt} format='date' />
                {days === 0 ? <span className='text-2xs text-destructive'>지남</span> : null}
                {days ? <span className='text-2xs text-warning'>{days}일 남음</span> : null}
            </span>
        )
    }

    const renderLimit = () => {
        if (choices.data === undefined) return choices.isError ? '요청 한도를 불러오지 못했습니다.' : '요청 한도를 불러오는 중입니다.'
        if (choices.data.perMinute === null) return '요청 한도 없음'
        return `요청 한도 1분에 ${formatCount(choices.data.perMinute)}회 · 내 토큰을 모두 합쳐 셉니다`
    }

    const columns: readonly ResourceTableColumn<ApiToken>[] = [
        {
            key: 'name',
            label: '이름',
            isPriority: true,
            render: (token) => (
                <span
                    title={getTokenName(token)}
                    className={`block max-w-36 truncate leading-normal md:max-w-64 ${token.name === null ? 'text-muted-foreground' : 'font-medium'}`}>
                    {getTokenName(token)}
                </span>
            ),
        },
        { key: 'last4', label: '토큰', render: ({ last4 }) => <ApiTokenHint last4={last4} /> },
        {
            key: 'permissions',
            label: '권한',
            isPriority: true,
            render: (token) => (
                <Button
                    variant='link'
                    size='sm'
                    aria-label={`${getTokenName(token)} 권한 ${token.permissions.length}개 보기`}
                    onClick={() => handleOpen('view', token)}
                    className='h-auto max-w-28 justify-start px-0 font-normal text-foreground md:max-w-72'>
                    <span className='truncate leading-normal'>{summarizeApiPermissions(token.permissions)}</span>
                </Button>
            ),
        },
        { key: 'expiresAt', label: '만료', render: renderExpiry },
        {
            key: 'lastUsedAt',
            label: '마지막 사용',
            render: ({ lastUsedAt }) =>
                lastUsedAt === null ? <span className='text-2xs text-muted-foreground'>쓴 적 없음</span> : <Timestamp value={lastUsedAt} />,
        },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        {
            key: 'revoke',
            label: '폐기',
            isPriority: true,
            className: 'w-10 px-0! text-center',
            render: (token) => (
                <Button
                    variant='ghost'
                    size='bar-icon'
                    aria-label={`${getTokenName(token)} 폐기`}
                    data-token-revoke={token.id}
                    onClick={() => handleOpen('revoke', token)}
                    className='w-10 text-muted-foreground hover:text-destructive'>
                    <Trash2 aria-hidden='true' />
                </Button>
            ),
        },
    ]

    return (
        <>
            <ConsolePage
                title='API 토큰'
                end={<BarButton label='토큰 발급' icon={<Plus />} tone='primary' onClick={() => setIsIssueOpen(true)} />}
                toolbar={
                    <p className='flex h-9 shrink-0 items-center border-b border-border bg-card px-3.5 text-2xs text-muted-foreground tabular-nums'>
                        <span className='truncate leading-normal'>{renderLimit()}</span>
                    </p>
                }
                bottom={<ListFooter {...ADDRESS} pagination={tokens && { total: tokens.length }} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...ADDRESS}
                        label='API 토큰 목록'
                        columns={columns}
                        rows={tokens}
                        getRowId={({ id }) => id.toString()}
                        getRowName={getTokenName}
                        empty={{
                            title: 'API 토큰이 없습니다',
                            description: '토큰을 발급하면 프로그램에서 내 자료의 API 를 부를 수 있습니다.',
                            icon: <KeyRound />,
                        }}
                        hasFailed={isError}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <CredentialIssueDialog
                open={isIssueOpen}
                title='API 토큰 발급'
                description='프로그램에 필요한 권한만 고르세요. 권한은 나중에 바꿀 수 없습니다.'
                secretName='토큰'
                initialFocusRef={nameRef}
                onOpenChange={setIsIssueOpen}>
                {({ isPending, issue }) => (
                    <ApiTokenIssueForm
                        nameRef={nameRef}
                        choices={choices.data?.permissions}
                        hasChoicesFailed={choices.isError}
                        isPending={isPending}
                        onRetryChoices={() => void choices.refetch()}
                        onIssue={issue}
                    />
                )}
            </CredentialIssueDialog>
            {target ? (
                <>
                    <QuickView
                        isOpen={openPanel === 'view'}
                        title={getTokenName(target)}
                        description='토큰의 권한'
                        items={[
                            { id: 'last4', label: '토큰', value: <ApiTokenHint last4={target.last4} /> },
                            { id: 'expires', label: '만료', value: renderExpiry(target) },
                            { id: 'created', label: '만든 날', value: <Timestamp value={target.createdAt} format='date' /> },
                        ]}
                        onOpenChange={(isOpen) => setOpenPanel(isOpen ? 'view' : null)}>
                        <ApiPermissionFacts permissions={target.permissions} />
                    </QuickView>
                    <ConfirmDialog
                        open={openPanel === 'revoke'}
                        onOpenChange={(isOpen) => setOpenPanel(isOpen ? 'revoke' : null)}
                        title={`'${getTokenName(target)}' 토큰을 폐기할까요?`}
                        description={describeRevoke(target)}
                        cancelLabel='취소'
                        confirmLabel='폐기'
                        pendingLabel='폐기하는 중'
                        onConfirm={handleRevoke}
                        onCloseAutoFocus={handleRevokeCloseFocus}
                    />
                </>
            ) : null}
        </>
    )
}
