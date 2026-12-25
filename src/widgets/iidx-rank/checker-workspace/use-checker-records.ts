'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import { nextCheckerLamp } from '@entities/iidx-rank/checker/checker-lamp'
import { NO_PLAY_LAMP, type RecordInput } from '@entities/iidx-rank/checker/checker.dto'
import { useChecker, useRefreshChecker, useSaveRecord } from '@entities/iidx-rank/checker/checker.query'
import type { CheckerMode } from '@shared/iidx-rank/constants/checker'

type UseCheckerRecordsOptions = {
    initialUserId: string | null
    mode: CheckerMode
    onRequestSignIn: () => void
}

const LAMP_LOCKED_TOAST_ID = 'checker-lamp-locked'

/**
 * Records of the viewer and the ways to change them. Records that were already read stay usable after a failed refetch.
 * @param options - `initialUserId` is the user that the server read for this screen, `onRequestSignIn` runs when a visitor tries to save
 */
export const useCheckerRecords = ({ initialUserId, mode, onRequestSignIn }: UseCheckerRecordsOptions) => {
    const t = useTranslations('checker')
    const { isAligned, viewerId, isSessionPending, hasSessionError } = useViewerIdentity(initialUserId)
    const userId = initialUserId ?? ''
    const isAuthenticated = isAligned && viewerId !== null
    const { data, isError, isPending, refetch } = useChecker(userId, isAuthenticated)
    const detailSave = useSaveRecord(userId)
    const quickSave = useSaveRecord(userId, false)
    const refresh = useRefreshChecker(userId)

    const isRecordsPending = !isAligned || (viewerId !== null && (isSessionPending || isPending))
    const hasLoadError = isAuthenticated && !isRecordsPending && isError
    const isLoadFailed = hasLoadError && data === undefined
    const isSaving = detailSave.isPending || quickSave.isPending
    const isLocked = isRecordsPending || isSaving || isLoadFailed
    const pendingInput = [detailSave, quickSave].find((mutation) => mutation.isPending)?.variables ?? null
    const records = isAuthenticated && !isRecordsPending ? (data?.records ?? []) : []
    const recordsByChartId = new Map(records.map((record) => [record.chartId, record]))

    const save = (input: RecordInput, onSaved: () => void) => {
        if (isLocked) return
        if (!isAuthenticated) {
            onRequestSignIn()
            return
        }
        detailSave.mutate(input, { onSuccess: onSaved })
    }

    const advanceLamp = (chart: Chart) => {
        if (isLocked) return
        if (!isAuthenticated) {
            onRequestSignIn()
            return
        }

        const currentLamp = recordsByChartId.get(chart.id)?.lamp ?? NO_PLAY_LAMP
        const nextLamp = nextCheckerLamp(currentLamp, mode)
        if (nextLamp === currentLamp) {
            toast.info(t('lampLocked'), { id: LAMP_LOCKED_TOAST_ID })
            return
        }
        quickSave.mutate({ chartId: chart.id, lamp: nextLamp })
    }

    return {
        isAligned,
        isAuthenticated,
        isSessionConfirmed: isAuthenticated && !isSessionPending && !hasSessionError,
        isRecordsPending,
        hasLoadError,
        isLoadFailed,
        isLocked,
        isDetailSaving: detailSave.isPending,
        pendingInput,
        recordsByChartId,
        refresh: { isPending: refresh.isPending, isDisabled: refresh.isPending || isRecordsPending, onRefresh: () => refresh.mutate() },
        save,
        advanceLamp,
        retry: () => refetch(),
    }
}
