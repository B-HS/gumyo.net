'use client'

import type { FC } from 'react'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'

const LABELS = {
    ...LEAVE_TEXT.ko,
    description: '아직 저장하지 않은 변경이 있습니다. 지금 나가면 입력은 이 브라우저에만 백업되고, 이 편집 화면을 다시 열면 복원할 수 있습니다.',
} as const

export const EditorLeaveGuard: FC = () => {
    const { isDirty, isSaving, operation } = useEditorSession()

    return <UnsavedChangesGuard isDirty={isDirty || isSaving || operation !== null} labels={LABELS} />
}
