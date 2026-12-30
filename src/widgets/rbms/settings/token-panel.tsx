'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { useIssueApiToken, useRevokeApiToken } from '@entities/rbms/token/token.query'
import { apiTokensQueryOptions } from '@entities/rbms/token/token.query-options'
import type { ApiToken } from '@entities/rbms/token/token.schema'
import { IssuedSecret } from '@features/issued-secret/issued-secret'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'
import { TokenIssueForm } from '@widgets/rbms/settings/token-issue-form'

const MISSING = '—'
const SKELETON_ROW_COUNT = 3

export const TokenPanel: FC = () => {
    const labelInputRef = useRef<HTMLInputElement>(null)
    const issueButtonRef = useRef<HTMLButtonElement>(null)
    const revokeButtonRef = useRef<HTMLButtonElement>(null)
    const [isIssueOpen, setIsIssueOpen] = useState(false)
    const [issuedToken, setIssuedToken] = useState<string | null>(null)
    const [revokeTarget, setRevokeTarget] = useState<ApiToken | null>(null)
    const [isRevokeOpen, setIsRevokeOpen] = useState(false)

    const t = useTranslations('settings.tokenPanel')
    const tPages = useTranslations('pages')
    const tUi = useTranslations('ui')
    const { data: tokens, isError, isFetching, refetch } = useQuery(apiTokensQueryOptions())
    const issue = useIssueApiToken()
    const revoke = useRevokeApiToken()

    const openIssue = () => setIsIssueOpen(true)

    const issueToken = async (label: string) => {
        const { token } = await issue.mutateAsync(label)
        issue.reset()
        setIssuedToken(token)
        toast.success(t('issued'))
        return true
    }

    const openRevoke = (token: ApiToken, button: HTMLButtonElement) => {
        revokeButtonRef.current = button
        setRevokeTarget(token)
        setIsRevokeOpen(true)
    }

    const revokeToken = async () => {
        if (revokeTarget === null) return
        await revoke.mutateAsync(revokeTarget.id)
        toast.success(t('revoked'))
    }

    const handleRevokeCloseFocus = (event: Event) => {
        if (revokeButtonRef.current?.isConnected) return
        event.preventDefault()
        issueButtonRef.current?.focus()
    }

    const columns: DataTableColumn<ApiToken>[] = [
        { key: 'label', label: t('columnLabel'), isFlexible: true, renderCell: ({ label }) => label || t('unnamed') },
        { key: 'id', label: t('columnId'), width: 160, isMono: true, renderCell: ({ id }) => id },
        {
            key: 'created_at',
            label: t('columnIssuedAt'),
            width: 144,
            align: 'end',
            renderCell: ({ created_at: createdAt }) => <EpochTime value={createdAt} />,
        },
        {
            key: 'last_used_at',
            label: t('columnLastUsedAt'),
            width: 144,
            align: 'end',
            renderCell: ({ last_used_at: lastUsedAt }) => (lastUsedAt === null ? MISSING : <EpochTime value={lastUsedAt} />),
        },
        {
            key: 'action',
            label: '',
            width: 72,
            align: 'end',
            renderCell: (token) => (
                <Button type='button' variant='ghost' size='sm' onClick={({ currentTarget }) => openRevoke(token, currentTarget)}>
                    {t('revoke')}
                </Button>
            ),
        },
    ]

    const renderList = () => {
        if (!tokens && isError) return <SettingsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={refetch} />
        if (tokens?.length === 0)
            return (
                <EmptyState
                    size='section'
                    title={t('emptyTitle')}
                    description={t('emptyDescription')}
                    action={
                        <Button type='button' variant='outline' size='sm' onClick={openIssue}>
                            {t('issue')}
                        </Button>
                    }
                />
            )

        return (
            <DataTable
                label={tokens ? t('caption') : tUi('loading')}
                columns={columns}
                rows={tokens}
                getRowKey={({ id }) => id}
                skeletonRowCount={SKELETON_ROW_COUNT}
            />
        )
    }

    return (
        <Section
            title={t('title')}
            end={<BarButton ref={issueButtonRef} label={t('issue')} onClick={openIssue} />}
            foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
            {issuedToken !== null && (
                <div className='border-b border-border'>
                    <IssuedSecret
                        title={t('issuedTitle')}
                        description={t('issuedWarning')}
                        secret={issuedToken}
                        copyLabel={t('copy')}
                        copyMessages={{ success: tPages('copyButton.copied'), error: tPages('copyButton.failed') }}
                        closeLabel={tUi('close')}
                        onClose={() => setIssuedToken(null)}
                    />
                </div>
            )}
            {renderList()}
            <SubmitDialog
                slot='token-issue-dialog'
                open={isIssueOpen}
                title={t('dialogTitle')}
                description={t('dialogDescription')}
                initialFocusRef={labelInputRef}
                onOpenChange={setIsIssueOpen}>
                {({ isPending, submit }) => (
                    <TokenIssueForm inputRef={labelInputRef} isPending={isPending} onSubmit={(label) => submit(issueToken(label))} />
                )}
            </SubmitDialog>
            <ConfirmDialog
                open={isRevokeOpen}
                title={t('revokeTitle')}
                description={t('revokeDescription', { name: revokeTarget?.label || revokeTarget?.id || '' })}
                cancelLabel={tUi('cancel')}
                confirmLabel={t('revokeConfirm')}
                onConfirm={revokeToken}
                onOpenChange={setIsRevokeOpen}
                onCloseAutoFocus={handleRevokeCloseFocus}
            />
        </Section>
    )
}
