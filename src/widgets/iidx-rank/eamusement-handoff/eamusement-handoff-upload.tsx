'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect, useRef } from 'react'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import { sendHandoffResult } from '@entities/iidx-rank/eamusement/eamusement-handoff'
import { EXTENSION_IMPORT_CHANNEL, type ImportInput } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { useImportRecords } from '@entities/iidx-rank/eamusement/eamusement.query'
import { EamusementHandoffFailure } from '@features/iidx-rank/eamusement-handoff-failure/eamusement-handoff-failure'
import { EamusementHandoffProgress } from '@features/iidx-rank/eamusement-handoff-progress/eamusement-handoff-progress'
import { VIEWER_CHANGED_ERROR_CODE } from '@shared/iidx-rank/constants/viewer'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { RetryButton } from '@shared/ui/retry-button'
import { SignInPrompt } from '@widgets/iidx-rank/auth/sign-in-prompt'
import { EamusementHandoffResult } from '@widgets/iidx-rank/eamusement-handoff/eamusement-handoff-result'

type EamusementHandoffUploadProps = {
    handoffId: string
    input: ImportInput
    initialUserId: string | null
}

type UploadImport = ReturnType<typeof useImportRecords>['mutateAsync']

const AUTH_REQUIRED_CODE = 'AUTH_REQUIRED'
const SIGNED_OUT_VIEWER_ID = ''

const getOutcomeCode = (error: unknown) => {
    const code = getApiErrorCode(error)
    return code === VIEWER_CHANGED_ERROR_CODE ? AUTH_REQUIRED_CODE : code
}

const uploadHandoff = async (uploadImport: UploadImport, handoffId: string, input: ImportInput) => {
    try {
        const result = await uploadImport(input)

        sendHandoffResult(window, handoffId, { status: 'success', result })
    } catch (error) {
        sendHandoffResult(window, handoffId, { status: 'failed', code: getOutcomeCode(error) })
    }
}

export const EamusementHandoffUpload: FC<EamusementHandoffUploadProps> = ({ handoffId, input, initialUserId }) => {
    const hasStartedRef = useRef(false)
    const t = useTranslations()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const importRecords = useImportRecords({
        viewerId: viewerId ?? SIGNED_OUT_VIEWER_ID,
        channelHint: EXTENSION_IMPORT_CHANNEL,
        isSuccessToastEnabled: false,
    })
    const { mutateAsync: uploadImport } = importRecords
    const isSignedIn = isAligned && viewerId !== null

    useEffect(() => {
        if (!isSignedIn || hasStartedRef.current) return

        hasStartedRef.current = true
        void uploadHandoff(uploadImport, handoffId, input)
    }, [isSignedIn, uploadImport, handoffId, input])

    if (importRecords.isSuccess) return <EamusementHandoffResult result={importRecords.data} />

    if (isAligned && viewerId === null) return <SignInPrompt title={t('import.signInTitle')} description={t('import.signInDescription')} />

    if (importRecords.isError) {
        return (
            <EamusementHandoffFailure code={getApiErrorCode(importRecords.error)}>
                <RetryButton label={t('common.retry')} busyLabel={t('ui.loading')} onRetry={() => uploadHandoff(uploadImport, handoffId, input)} />
            </EamusementHandoffFailure>
        )
    }

    return <EamusementHandoffProgress title={t('import.uploadingTitle')} description={t('import.uploadingDescription')} />
}
