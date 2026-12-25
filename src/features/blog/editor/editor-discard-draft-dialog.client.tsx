'use client'

import type { FC, ReactElement } from 'react'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type EditorDiscardDraftDialogProps = { trigger: ReactElement }

export const EditorDiscardDraftDialog: FC<EditorDiscardDraftDialogProps> = ({ trigger }) => {
    const { requestDiscardDraft } = useEditorSession()

    return (
        <ConfirmDialog
            trigger={trigger}
            title='작업본 버리기'
            description='저장된 작업본을 지우고 지금 공개된 내용으로 편집기를 다시 채웁니다. 버린 작업본은 되돌릴 수 없습니다.'
            cancelLabel='닫기'
            confirmLabel='작업본 버리기'
            onConfirm={requestDiscardDraft}
        />
    )
}
