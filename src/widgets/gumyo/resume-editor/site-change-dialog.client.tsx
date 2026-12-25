'use client'

import type { FC } from 'react'
import { SAVE_BAR_LABELS } from '@shared/gumyo/constants/label'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type SiteChangeDialogProps = { open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void }

/** Asks before saving puts another web resume on the site, which shows the one that its owner updated last. */
export const SiteChangeDialog: FC<SiteChangeDialogProps> = ({ open, onOpenChange, onConfirm }) => (
    <ConfirmDialog
        open={open}
        onOpenChange={onOpenChange}
        title='이력서 사이트의 내용이 바뀝니다'
        description='이력서 사이트는 가장 최근에 내용을 저장한 웹 이력서를 보여 줍니다. 저장하면 공개 여부와 관계없이 이 이력서가 바로 표시됩니다.'
        cancelLabel='취소'
        confirmLabel={SAVE_BAR_LABELS.save}
        isDestructive={false}
        onConfirm={onConfirm}
    />
)
