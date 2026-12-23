'use client'
import { type FC, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { parseHandoffPayload, readHandoffMessage, sendHandoffReady, sendHandoffResult } from '@entities/eamusement/eamusement-handoff'
import { EamusementHandoffFailure } from '@features/eamusement-handoff-failure/eamusement-handoff-failure'
import { ExtensionStoreLink } from '@features/extension-store-link/extension-store-link'
import { IMPORT_HANDOFF_WAIT_MS } from '@shared/constants/eamusement'
import { Link } from '@shared/i18n/navigation'
import { EamusementHandoffPending } from '@widgets/eamusement-handoff/eamusement-handoff-pending'
import { EamusementHandoffUpload } from '@widgets/eamusement-handoff/eamusement-handoff-upload'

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
    const t = useTranslations('import')
    const tExtension = useTranslations('extension')
    const settingsLink = (
        <Button variant='outline' size='sm' asChild>
            <Link href='/settings'>{t('guideSettingsLink')}</Link>
        </Button>
    )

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
            <Empty
                className='min-h-64 flex-1 bg-transparent'
                title={t('missingTitle')}
                description={t('missingDescription')}
                action={
                    <div className='grid justify-items-center gap-3'>
                        <div className='flex min-w-0 flex-wrap items-center justify-center gap-2'>
                            <Button size='sm' asChild>
                                <ExtensionStoreLink>{tExtension('storeInstall')}</ExtensionStoreLink>
                            </Button>
                            {settingsLink}
                        </div>
                        <p className='text-xs text-muted-foreground'>{tExtension('browserHint')}</p>
                    </div>
                }
            />
        )
    }

    if (handoff === null && isExtensionSilent) {
        return <Empty className='min-h-64 flex-1 bg-transparent' title={t('guideTitle')} description={t('guideDescription')} action={settingsLink} />
    }

    if (handoff === null) return <EamusementHandoffPending />
    if (handoff.payload.status !== 'VALID') return <EamusementHandoffFailure code={handoff.payload.status}>{settingsLink}</EamusementHandoffFailure>

    return (
        <EamusementHandoffUpload key={handoff.handoffId} handoffId={handoff.handoffId} input={handoff.payload.input} initialUserId={initialUserId} />
    )
}
