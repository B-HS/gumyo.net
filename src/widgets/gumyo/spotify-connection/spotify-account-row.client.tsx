'use client'

import { Ellipsis, KeyRound, Pencil, RefreshCw, Unplug } from 'lucide-react'
import Link from 'next/link'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Switch } from '@sharpening/core/components/switch'
import { useUpdateMySpotifyAccount } from '@entities/gumyo/spotify/spotify.query'
import type { SpotifyAccount } from '@entities/gumyo/spotify/spotify.schema'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { isNotFoundError } from '@shared/api/api-error'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { CountText } from '@shared/ui/count-text'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { getSpotifyAccountName, OWN_KEYS_PATH } from '@widgets/gumyo/spotify-connection/spotify-account-url'

type SpotifyAccountRowProps = {
    account: SpotifyAccount
    canConnect: boolean
    onConnect: () => void
    onRequestDelete: () => void
}

const NAME_MAX_LENGTH = 100
const COUNT_LINK_CLASS = 'underline-offset-4 hover:underline max-sm:hidden'

/** One connected account. A change sends the wanted value and locks only this row. Turning it off asks first, because every key and widget stops. */
export const SpotifyAccountRow: FC<SpotifyAccountRowProps> = ({ account, canConnect, onConnect, onRequestDelete }) => {
    const { id, displayName, email, isActive, isLinked, keyCount, widgetTokenCount } = account

    const [openDialog, setOpenDialog] = useState<'rename' | 'pause' | null>(null)

    const { mutateAsync: update, isPending, variables } = useUpdateMySpotifyAccount()

    const name = getSpotifyAccountName(account)
    const wantedIsActive = isPending ? (variables.changes.isActive ?? isActive) : isActive

    const change = async (changes: Parameters<typeof update>[0]['changes'], message: string) => {
        try {
            await update({ id, changes })
            toast.success(message)
            return true
        } catch (error) {
            return isNotFoundError(error)
        }
    }

    const handleActiveChange = (nextIsActive: boolean) => {
        if (isPending) return
        if (nextIsActive) {
            void change({ isActive: true }, '계정을 켰습니다.')
            return
        }
        setOpenDialog('pause')
    }

    const handleRename = async (nextName: string) => {
        const nextDisplayName = nextName === '' ? null : nextName
        if (nextDisplayName === displayName) return true
        return change({ displayName: nextDisplayName }, nextDisplayName === null ? '이름을 비웠습니다.' : '이름을 바꿨습니다.')
    }

    const menuItems: readonly ActionMenuItem[] = [
        { key: 'rename', label: '이름 바꾸기', icon: <Pencil />, isDisabled: isPending, onSelect: () => setOpenDialog('rename') },
        {
            key: 'keys',
            label: `키 ${formatCount(keyCount)}개, 위젯 ${formatCount(widgetTokenCount)}개 보기`,
            icon: <KeyRound />,
            href: OWN_KEYS_PATH,
        },
        ...(isLinked ? [] : [{ key: 'reconnect', label: '다시 연결', icon: <RefreshCw />, isDisabled: !canConnect, onSelect: onConnect }]),
        { key: 'delete', label: '연동 끊기', icon: <Unplug />, isDestructive: true, isDisabled: isPending, onSelect: onRequestDelete },
    ]

    return (
        <>
            <ListRow
                title={name}
                description={email ?? 'Spotify 이메일 없음'}
                trailing={
                    <>
                        <StatusBadge tone={isLinked ? 'success' : 'warning'} label={isLinked ? '연결됨' : '끊김'} className='me-2' />
                        <Link
                            href={`${OWN_KEYS_PATH}?kind=spotify`}
                            aria-label={`${name} 키 ${keyCount}개`}
                            prefetch={false}
                            className={COUNT_LINK_CLASS}>
                            <CountText label='키' value={keyCount} />
                        </Link>
                        <Link
                            href={`${OWN_KEYS_PATH}?kind=widget`}
                            aria-label={`${name} 위젯 ${widgetTokenCount}개`}
                            prefetch={false}
                            className={COUNT_LINK_CLASS}>
                            <CountText label='위젯' value={widgetTokenCount} />
                        </Link>
                        <Switch
                            aria-label={`${name} 사용`}
                            aria-busy={isPending || undefined}
                            aria-disabled={isPending || undefined}
                            checked={wantedIsActive}
                            onCheckedChange={handleActiveChange}
                            className='mx-2 aria-disabled:cursor-progress aria-disabled:opacity-40'
                        />
                    </>
                }
                action={
                    <ActionMenu
                        items={menuItems}
                        trigger={
                            <Button
                                variant='ghost'
                                size='bar-icon'
                                aria-label={`${name} 메뉴`}
                                data-spotify-account={id}
                                className='h-full w-10 border-s border-border text-muted-foreground hover:text-foreground'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                    />
                }
            />
            <NameDialog
                open={openDialog === 'rename'}
                onOpenChange={(isOpen) => setOpenDialog(isOpen ? 'rename' : null)}
                title='이름 바꾸기'
                description='비우면 Spotify 아이디로 보이고, 다시 연결할 때 Spotify 이름을 씁니다.'
                label='이름'
                initialName={displayName ?? ''}
                maxLength={NAME_MAX_LENGTH}
                isEmptyAllowed
                shouldSelectText
                submitLabel='저장'
                cancelLabel='취소'
                onSubmit={handleRename}
            />
            <ConfirmDialog
                open={openDialog === 'pause'}
                onOpenChange={(isOpen) => setOpenDialog(isOpen ? 'pause' : null)}
                title={`'${name}' 계정을 끌까요?`}
                description='이 계정의 키와 위젯이 모두 멈춥니다. 다시 켜면 그대로 쓸 수 있습니다.'
                cancelLabel='취소'
                confirmLabel='끄기'
                onConfirm={() => change({ isActive: false }, '계정을 껐습니다. 키와 위젯이 멈췄습니다.')}
            />
        </>
    )
}
