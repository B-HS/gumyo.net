import { isUnauthorizedError } from '@entities/drive/drive.error'
import type { DriveOutcome, DriveSelection } from '@entities/drive/drive.type'
import { isApiError } from '@shared/api/api-error'

type BatchResult = DriveOutcome & { isLoginEnded: boolean }

type RunDriveBatchesOptions = {
    batches: readonly DriveSelection[]
    send: (batch: DriveSelection) => Promise<DriveOutcome>
    onProgress?: (outcome: DriveOutcome) => void
}

const UNKNOWN_ERROR_CODE = 'INTERNAL_ERROR'

const createFailures = ({ assetIds, folderIds }: DriveSelection, code: string): DriveOutcome['failed'] => [
    ...folderIds.map((id) => ({ kind: 'folder' as const, id, code })),
    ...assetIds.map((id) => ({ kind: 'asset' as const, id, code })),
]

/**
 * Sends the parts of a selection one after another and adds up what became of them. It never throws.
 * When a request itself fails, the rest is not sent and counts as failed with the same code.
 */
export const runDriveBatches = async ({ batches, send, onProgress }: RunDriveBatchesOptions): Promise<BatchResult> => {
    const runFrom = async (index: number, sum: DriveOutcome): Promise<BatchResult> => {
        const batch = batches.at(index)
        if (batch === undefined) return { ...sum, isLoginEnded: false }

        try {
            const { done, failed } = await send(batch)
            const nextSum = { done: [...sum.done, ...done], failed: [...sum.failed, ...failed] }
            onProgress?.(nextSum)
            return await runFrom(index + 1, nextSum)
        } catch (error) {
            if (!isApiError(error)) console.error(error)
            const code = isApiError(error) ? error.code : UNKNOWN_ERROR_CODE
            const unsent = batches.slice(index).flatMap((rest) => createFailures(rest, code))
            return { done: sum.done, failed: [...sum.failed, ...unsent], isLoginEnded: isUnauthorizedError(error) }
        }
    }

    return runFrom(0, { done: [], failed: [] })
}
