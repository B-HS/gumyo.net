'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { readMathResults } from '@entities/memo/settings/settings.schema'
import type { InsertKind } from '@features/memo/attachment/insert-kind'
import { BodyNotice } from '@features/memo/body-notice/body-notice'
import { usePagePeople } from '@features/memo/people/use-page-people'
import type { MarkedThreads } from '@features/memo/comment/thread-marks'
import { UnlockForm } from '@features/memo/lock/unlock-form'
import { useMemoBody } from '@features/memo/memo-store/use-memo-body'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import type { ShownPeer } from '@features/memo/presence/use-peers'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { MemoBlocks } from '@widgets/memo/body-pane/memo-blocks.client'

type MemoBodyProps = {
    page: MemoPage
    isEditable: boolean
    onEditorChange: (editor: Editor | null) => void
    onSyncedEditorChange: (editor: Editor | null) => void
    onLinkRequest: () => void
    onInsertRequest: (kind: InsertKind) => void
    onEventRequest: (day: string) => void
    onMoveRequest: (blockIds: readonly string[]) => void
    onCommentRequest?: (place: ThreadPlace) => void
    /** The conversations about parts of the text. */
    marked: MarkedThreads | null
    peers: readonly ShownPeer[]
}

const SKELETON_COUNT = 4
const TOO_LARGE_CODE = 'MEMO_DOCUMENT_TOO_LARGE'

const BodySkeleton: FC = () => {
    const t = useTranslations('memo')
    return <ListSkeleton label={t('bodyLabel')} count={SKELETON_COUNT} />
}

const BodyEditor = dynamic(() => import('@features/memo/body-editor/body-editor').then((module) => module.BodyEditor), {
    ssr: false,
    loading: () => <BodySkeleton />,
})

/** The text of a memo in the editor, or a word on why it is not there. */
export const MemoBody: FC<MemoBodyProps> = ({
    page,
    isEditable,
    onEditorChange,
    onSyncedEditorChange,
    onLinkRequest,
    onInsertRequest,
    onEventRequest,
    onMoveRequest,
    onCommentRequest,
    marked,
    peers,
}) => {
    const t = useTranslations('memo')
    const { bodies, sync } = useMemoStore()
    const { settings } = useMemoState()
    const people = usePagePeople(page)
    const { status, document, refusal } = useMemoBody(page.id)

    const handleDiscard = async () => {
        await bodies.discard(page.id)
        toast(t('bodyDiscarded'))
    }

    if (status === 'outdated')
        return (
            <>
                <BodyNotice text={t('bodyOutdated')}>
                    <Button type='button' size='sm' variant='outline' onClick={() => window.location.reload()}>
                        {t('bodyReload')}
                    </Button>
                </BodyNotice>
                <MemoBlocks page={page} />
            </>
        )
    if (status === 'locked' && page.encryption !== null) return <UnlockForm encryption={page.encryption} />
    if (status === 'missing')
        return (
            <LoadError
                title={t('bodyMissingTitle')}
                description={t('bodyMissingDescription')}
                retryLabel={t('retry')}
                onRetry={() => sync()}
                className='p-0'
            />
        )
    if (status === 'loading' || document === null) return <BodySkeleton />

    return (
        <>
            {refusal === null ? null : (
                <BodyNotice text={t(refusal === TOO_LARGE_CODE ? 'bodyRefusedLarge' : 'bodyRefused')}>
                    <Button type='button' size='sm' variant='outline' onClick={() => void bodies.retry(page.id)}>
                        {t('retry')}
                    </Button>
                    <Button type='button' size='sm' variant='ghost' onClick={() => void handleDiscard()}>
                        {t('bodyDiscard')}
                    </Button>
                </BodyNotice>
            )}
            <BodyEditor
                key={document.guid}
                pageId={page.id}
                document={document}
                label={t('bodyLabel')}
                isEditable={isEditable && refusal === null}
                mathResults={readMathResults(settings)}
                onEditorChange={onEditorChange}
                onSyncedEditorChange={onSyncedEditorChange}
                onHoldChange={(isHeld) => bodies.setHeld(page.id, isHeld)}
                onLinkRequest={onLinkRequest}
                onInsertRequest={onInsertRequest}
                onEventRequest={onEventRequest}
                onMoveRequest={page.encryption === null ? onMoveRequest : undefined}
                onCommentRequest={onCommentRequest}
                people={people}
                marked={marked}
                peers={peers}
            />
        </>
    )
}
