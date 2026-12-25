'use client'

import { CalendarX, EyeOff, FileX } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { FieldDescription } from '@sharpening/core/components/field'
import { EditorDiscardDraftDialog } from '@features/blog/editor/editor-discard-draft-dialog.client'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

const BLOCK_CLASS_NAME = 'flex flex-col items-start gap-2.5 border-t border-border p-3.5'

export const EditorPublishActions: FC = () => {
    const { saved, operation, requestUnpublish } = useEditorSession()
    const isLocked = operation !== null

    if (saved.status === 'scheduled') {
        return (
            <div data-slot='editor-publish-actions' className={BLOCK_CLASS_NAME}>
                <FieldDescription>예약을 취소하면 초안으로 돌아가고, 지금 편집기의 내용이 초안으로 저장됩니다.</FieldDescription>
                <ConfirmDialog
                    trigger={
                        <Button type='button' variant='outline' size='sm' disabled={isLocked}>
                            <CalendarX aria-hidden='true' />
                            예약 취소
                        </Button>
                    }
                    title='예약 취소'
                    description='예약을 취소하고 초안으로 돌립니다. 지금 편집기의 내용이 초안으로 저장되고, 다시 발행할 때까지 독자에게 보이지 않습니다. 예약 시각이 이미 지났다면 독자에게 공개된 글을 내리게 됩니다.'
                    cancelLabel='닫기'
                    confirmLabel='예약 취소'
                    onConfirm={requestUnpublish}
                />
            </div>
        )
    }

    if (saved.status !== 'published') return null

    return (
        <div data-slot='editor-publish-actions' className={BLOCK_CLASS_NAME}>
            <FieldDescription>
                공개를 멈추고 초안으로 돌립니다. 다시 발행할 때까지 독자에게 보이지 않습니다.
                {saved.hasDraft ? ' 작업본을 버리면 공개된 내용으로 편집기를 다시 채웁니다.' : null}
            </FieldDescription>
            <div className='flex flex-wrap gap-2 max-sm:w-full max-sm:flex-col'>
                <ConfirmDialog
                    trigger={
                        <Button type='button' variant='outline' size='sm' disabled={isLocked}>
                            <EyeOff aria-hidden='true' />
                            발행 취소
                        </Button>
                    }
                    title='발행 취소'
                    description='공개를 멈추고 초안으로 돌립니다. 지금 편집기의 내용이 초안으로 저장되고, 처음 공개한 시각은 남습니다.'
                    cancelLabel='닫기'
                    confirmLabel='발행 취소'
                    onConfirm={requestUnpublish}
                />
                {saved.hasDraft ? (
                    <EditorDiscardDraftDialog
                        trigger={
                            <Button type='button' variant='outline' size='sm' disabled={isLocked}>
                                <FileX aria-hidden='true' />
                                작업본 버리기
                            </Button>
                        }
                    />
                ) : null}
            </div>
        </div>
    )
}
