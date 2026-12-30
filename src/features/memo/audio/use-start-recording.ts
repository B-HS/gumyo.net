'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { insertBlocks } from '@features/memo/attachment/insert-blocks'
import type { RecordingPlace } from '@features/memo/audio/recorder'
import { useRecorder } from '@features/memo/audio/recorder-provider'
import { getBodyOwner } from '@features/memo/body-editor/body-owner'
import { formatLocalDateTime } from '@shared/lib/date'

const MEETING_LEVEL = 2
const REFUSED = 'NotAllowedError'

/** Begins a recording and says why it could not. */
export const useStartRecording = () => {
    const t = useTranslations('memo')
    const recorder = useRecorder()

    return async (place: RecordingPlace) => {
        try {
            const hasStarted = await recorder.start(place)
            if (!hasStarted) toast.error(t('recordRunning'))
            return hasStarted
        } catch (error) {
            toast.error(t(error instanceof DOMException && error.name === REFUSED ? 'recordRefused' : 'recordMissing'))
            return false
        }
    }
}

/** Records into a new sound at the cursor. It stands in the text from the beginning, so that the user can write below it. */
export const useInsertRecording = () => {
    const t = useTranslations('memo')
    const start = useStartRecording()

    return async (editor: Editor, isMeeting = false) => {
        const fileId = crypto.randomUUID()
        const name = `${t(isMeeting ? 'meeting' : 'recording')} ${formatLocalDateTime(new Date().toISOString())}`
        if (await start({ pageId: getBodyOwner(editor), blockFileId: fileId, name, earlier: null, isMeeting }))
            insertBlocks(editor, [
                ...(isMeeting ? [{ type: 'heading', attrs: { level: MEETING_LEVEL }, content: [{ type: 'text', text: name }] }] : []),
                { type: 'audio', attrs: { fileId, caption: name } },
            ])
    }
}
