'use client'

import { ExternalLink, FileQuestion, RotateCw } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DRAFT_LIST_PATH } from '@features/blog/editor/editor.constant'
import { EditorNotice } from '@features/blog/editor/editor-notice'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { BusyButton } from '@shared/ui/busy-button'

export const EditorUnconfirmedCreateAlert: FC = () => {
    const { problem, operation, retryUnconfirmedCreate } = useEditorSession()

    if (problem?.kind !== 'unconfirmed') return null

    return (
        <EditorNotice
            slot='editor-unconfirmed-create-alert'
            variant='destructive'
            icon={<FileQuestion />}
            title='새 글이 저장되었는지 확인하지 못했습니다'
            description='서버 응답을 받지 못해 글이 만들어졌는지 알 수 없습니다. 자동 저장을 멈췄고, 입력은 이 브라우저에 백업해 두었습니다. 다시 저장하면 글이 이미 만들어졌더라도 같은 글에 이어서 저장됩니다. 만들어진 글은 초안 목록(발행을 눌렀다면 공개 목록)에서 확인할 수 있습니다.'
            actions={
                <>
                    <Button asChild variant='outline' size='sm'>
                        <a href={DRAFT_LIST_PATH} target='_blank' rel='noreferrer'>
                            <ExternalLink aria-hidden='true' />
                            초안 목록 열기
                        </a>
                    </Button>
                    <Button asChild variant='outline' size='sm'>
                        <a href={ARTICLE_LIST_PATH} target='_blank' rel='noreferrer'>
                            <ExternalLink aria-hidden='true' />
                            공개 목록 열기
                        </a>
                    </Button>
                    <BusyButton
                        type='button'
                        variant='outline'
                        icon={<RotateCw aria-hidden='true' />}
                        isBusy={operation === 'save'}
                        disabled={operation !== null && operation !== 'save'}
                        onClick={retryUnconfirmedCreate}>
                        다시 저장
                    </BusyButton>
                </>
            }
        />
    )
}
