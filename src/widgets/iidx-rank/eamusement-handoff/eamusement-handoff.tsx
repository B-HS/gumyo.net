'use client'

import { Inbox, Puzzle } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { parseHandoffPayload, readHandoffMessage, sendHandoffReady, sendHandoffResult } from '@entities/iidx-rank/eamusement/eamusement-handoff'
import { EamusementHandoffFailure } from '@features/iidx-rank/eamusement-handoff-failure/eamusement-handoff-failure'
import { ExtensionStoreLink } from '@features/iidx-rank/extension-store-link/extension-store-link'
import { IMPORT_HANDOFF_WAIT_MS } from '@shared/iidx-rank/constants/eamusement'
import { EmptyState } from '@shared/ui/empty-state'
import { EamusementHandoffPending } from '@widgets/iidx-rank/eamusement-handoff/eamusement-handoff-pending'
import { EamusementHandoffUpload } from '@widgets/iidx-rank/eamusement-handoff/eamusement-handoff-upload'

type EamusementHandoffProps = {
    initialUserId: string | null
}

type ReceivedHandoff = {
    handoffId: string
    payload: ReturnType<typeof parseHandoffPayload>
}

export const EamusementHandoff: FC<EamusementHandoffProps> = ({ initialUserId }) => {
    const seenHandoffIdsRef = useRef<ReadonlySet<string>>(new Set())
    const [handoff, setHandoff] = useState<ReceivedHandoff | null>(null)
    const [isExtensionSilent, setIsExtensionSilent] = useState(false)
    const [hasExtensionResponded, setHasExtensionResponded] = useState(false)
    const t = useTranslations()

    useEffect(() => {
        const startWaiting = () => window.setTimeout(() => setIsExtensionSilent(true), IMPORT_HANDOFF_WAIT_MS)
        let waitTimerId = startWaiting()
        const handleMessage = (event: MessageEvent<unknown>) => {
            const message = readHandoffMessage(event, window)

            if (!message) return

            window.clearTimeout(waitTimerId)
            setHasExtensionResponded(true)

            if (message.type === 'hello') {
                setIsExtensionSilent(false)
                waitTimerId = startWaiting()
                sendHandoffReady(window)
                return
            }

            if (message.type === 'none') {
                setIsExtensionSilent(true)
                return
            }

            if (seenHandoffIdsRef.current.has(message.handoffId)) return

            const payload = parseHandoffPayload(message.payload)

            seenHandoffIdsRef.current = new Set([...seenHandoffIdsRef.current, message.handoffId])

            if (payload.status !== 'VALID') sendHandoffResult(window, message.handoffId, { status: 'failed', code: payload.status })

            setHandoff({ handoffId: message.handoffId, payload })
        }

        window.addEventListener('message', handleMessage)
        sendHandoffReady(window)

        return () => {
            window.removeEventListener('message', handleMessage)
            window.clearTimeout(waitTimerId)
        }
    }, [])

    if (handoff === null && isExtensionSilent && !hasExtensionResponded) {
        return (
            <EmptyState
                icon={<Puzzle />}
                title={t('import.missingTitle')}
                description={t('import.missingDescription')}
                action={
                    <Button asChild variant='outline' size='sm'>
                        <ExtensionStoreLink>{t('extension.storeInstall')}</ExtensionStoreLink>
                    </Button>
                }
            />
        )
    }

    if (handoff === null && isExtensionSilent) {
        return <EmptyState icon={<Inbox />} title={t('import.guideTitle')} description={t('import.guideDescription')} />
    }

    if (handoff === null) return <EamusementHandoffPending />
    if (handoff.payload.status !== 'VALID') return <EamusementHandoffFailure code={handoff.payload.status} />

    return (
        <EamusementHandoffUpload key={handoff.handoffId} handoffId={handoff.handoffId} input={handoff.payload.input} initialUserId={initialUserId} />
    )
}
