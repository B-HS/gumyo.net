'use client'

import { RotateCw, TriangleAlert, X } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { EditorOperation } from '@features/blog/editor/editor.type'
import { EditorNotice } from '@features/blog/editor/editor-notice'
import { getEditorErrorMessage } from '@features/blog/editor/get-editor-error-message'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { BusyButton } from '@shared/ui/busy-button'

const SAVE_FAILED_TITLE = '저장하지 못했습니다'
const FAILED_TITLE_BY_INTENT: Partial<Record<EditorOperation, string>> = {
    discard: '작업본을 버리지 못했습니다',
    reload: '최신 내용을 불러오지 못했습니다',
}
const RELOAD_FAILED_DESCRIPTION =
    '작업본은 버렸지만 공개된 내용을 불러오지 못했습니다. 편집기에 남은 내용은 버린 작업본이라 자동 저장을 멈췄습니다. 최신 내용을 불러온 뒤 이어서 써 주세요.'

export const EditorSaveAlert: FC = () => {
    const { problem, operation, retryProblem, dismissProblem } = useEditorSession()

    if (problem?.kind !== 'error' || !problem.isExplicit) return null

    const isReload = problem.intent === 'reload'

    return (
        <EditorNotice
            slot='editor-save-alert'
            variant='destructive'
            icon={<TriangleAlert />}
            title={FAILED_TITLE_BY_INTENT[problem.intent] ?? SAVE_FAILED_TITLE}
            description={isReload ? RELOAD_FAILED_DESCRIPTION : getEditorErrorMessage(problem.code)}
            actions={
                <>
                    <BusyButton
                        type='button'
                        variant='outline'
                        icon={<RotateCw aria-hidden='true' />}
                        isBusy={operation !== null}
                        onClick={retryProblem}>
                        {isReload ? '최신 내용 불러오기' : '다시 시도'}
                    </BusyButton>
                    {!isReload && (
                        <Button type='button' variant='ghost' size='sm' onClick={dismissProblem}>
                            <X aria-hidden='true' />
                            닫기
                        </Button>
                    )}
                </>
            }
        />
    )
}
