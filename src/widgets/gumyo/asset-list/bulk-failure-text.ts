import type { DriveAsset, DriveOutcome } from '@entities/drive/drive.type'

type NamedAsset = Pick<DriveAsset, 'id' | 'originalName'>

const SHOWN_NAME_COUNT = 5
const UNKNOWN_REASON = '잠시 뒤 다시 시도하세요.'
const UNAVAILABLE_REASON = '파일을 가져오지 못했습니다. 잠시 뒤 다시 시도하세요.'

/** Sentences for the codes of the hub, for one file of a request as well as for a whole request. */
export const BULK_REASON_BY_CODE = {
    DRIVE_ASSET_NOT_FOUND: '이미 없는 파일입니다.',
    DRIVE_FOLDER_NOT_FOUND: '옮길 폴더가 없습니다. 다시 고르세요.',
    DRIVE_FILE_TOO_LARGE: '100MB가 넘는 파일은 공개할 수 없습니다.',
    DRIVE_ALL_TIERS_FAILED: UNAVAILABLE_REASON,
    DRIVE_L3_DOWNLOAD_FAILED: UNAVAILABLE_REASON,
} as const

const REASONS = new Map<string, string>(Object.entries(BULK_REASON_BY_CODE))

const joinNames = (names: readonly string[]) => {
    const hiddenCount = names.length - SHOWN_NAME_COUNT
    return `${names.slice(0, SHOWN_NAME_COUNT).join(', ')}${hiddenCount > 0 ? ` 외 ${hiddenCount}개` : ''}`
}

/**
 * Names the files that could not be changed, together with the reason. Files with the same reason share one sentence.
 * @param assets - files of the request, which still have a name when the hub no longer knows them
 */
export const getBulkFailureText = (failed: DriveOutcome['failed'], assets: readonly NamedAsset[]) => {
    const failures = failed.flatMap(({ id, code }) => {
        const asset = assets.find((candidate) => candidate.id === id)
        return asset ? [{ name: asset.originalName, reason: REASONS.get(code) ?? UNKNOWN_REASON }] : []
    })

    return [...Map.groupBy(failures, ({ reason }) => reason)]
        .map(([reason, items]) => `${joinNames(items.map(({ name }) => name))}: ${reason}`)
        .join(' ')
}
