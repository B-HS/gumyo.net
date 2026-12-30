'use client'

import { FolderInput, Pin, PinOff, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { canEdit, canLeavePlace } from '@entities/memo/access/page-rights'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

type ChoiceBarProps = { chosen: readonly MemoPage[]; onDialogOpen: (dialog: MemoDialog) => void }

/** What can be done with all chosen memos at once. */
export const ChoiceBar: FC<ChoiceBarProps> = ({ chosen, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { pinMany } = useMemoCommands()
    const { removeChosen } = usePageActions(onDialogOpen)

    const isPinned = chosen.length > 0 && chosen.every((page) => page.isPinned)
    const canPin = chosen.length > 0 && chosen.every((page) => canEdit(page) && !page.isReadOnly)
    const canLeave = chosen.length > 0 && chosen.every((page) => canLeavePlace(pages, page))
    /** A page stays with its owner, so those of several people have no folder in common. */
    const hasOneSpace = new Set(chosen.map(({ share }) => share?.spaceId ?? null)).size === 1

    return (
        <div role='group' aria-label={t('choice.bar')} className='flex items-stretch'>
            <BarIconButton
                isWide
                label={t(isPinned ? 'choice.unpin' : 'choice.pin')}
                disabled={!canPin}
                onClick={() =>
                    pinMany(
                        chosen.filter((page) => page.isPinned === isPinned),
                        !isPinned,
                    )
                }>
                {isPinned ? <PinOff aria-hidden='true' /> : <Pin aria-hidden='true' />}
            </BarIconButton>
            <BarIconButton
                isWide
                label={t('choice.move')}
                disabled={!canLeave || !hasOneSpace}
                onClick={() => onDialogOpen({ type: 'move-many', pages: chosen })}>
                <FolderInput aria-hidden='true' />
            </BarIconButton>
            <BarIconButton isWide label={t('choice.remove')} disabled={!canLeave} onClick={() => removeChosen(chosen)}>
                <Trash2 aria-hidden='true' />
            </BarIconButton>
        </div>
    )
}
