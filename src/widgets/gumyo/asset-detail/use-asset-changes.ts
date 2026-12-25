'use client'

import { useRouter } from 'next/navigation'
import { deleteAsset, updateAsset } from '@entities/drive/drive.api'
import { downloadAsset } from '@entities/drive/drive.download'
import type { DriveAssetUpdateInput } from '@entities/drive/drive.type'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { QUERY_KEY } from '@shared/query/query-key'

type AssetChangeOptions = { userId: string; listHref: string }

const UNREADABLE_MESSAGE = '보관된 파일을 읽지 못했습니다. 잠시 뒤 다시 시도하세요.'
const MESSAGE_BY_CODE = {
    DRIVE_ASSET_NOT_FOUND: '이미 없는 파일입니다.',
    DRIVE_FOLDER_NOT_FOUND: '이미 없는 폴더입니다. 다른 폴더를 고르세요.',
    DRIVE_FILE_TOO_LARGE: '파일이 너무 커서 공개할 수 없습니다.',
    DRIVE_ALL_TIERS_FAILED: UNREADABLE_MESSAGE,
    DRIVE_L3_DOWNLOAD_FAILED: UNREADABLE_MESSAGE,
} as const

const createErrorReader = (fallback: string) => (error: unknown) => getConsoleErrorMessage(error, fallback, MESSAGE_BY_CODE)

/** Requests of one own file. Each failure shows a toast, except a refused name, which belongs below the input. */
export const useAssetChanges = (assetId: number, { userId, listHref }: AssetChangeOptions) => {
    const router = useRouter()

    const assetKeys = [QUERY_KEY.DRIVE.ASSETS(userId)]
    const driveKeys = [QUERY_KEY.DRIVE.USER(userId)]
    const update = (input: DriveAssetUpdateInput) => updateAsset(assetId, input)

    const download = useConsoleMutation({
        mutationFn: () => downloadAsset(assetId),
        invalidate: assetKeys,
        toErrorMessage: createErrorReader('내려받지 못했습니다.'),
    })
    const rename = useConsoleMutation({
        mutationFn: (originalName: string) => update({ originalName }),
        invalidate: assetKeys,
        successMessage: '이름을 바꿨습니다.',
    })
    const move = useConsoleMutation({
        mutationFn: (folderId: string | null) => update({ folderId }),
        invalidate: driveKeys,
        successMessage: '옮겼습니다.',
        toErrorMessage: createErrorReader('옮기지 못했습니다.'),
    })
    const changeVisibility = useConsoleMutation({
        mutationFn: (isPublic: boolean) => update({ isPublic }),
        invalidate: assetKeys,
        successMessage: ({ isPublic }) => (isPublic ? '공개로 바꿨습니다.' : '비공개로 바꿨습니다.'),
        toErrorMessage: createErrorReader('공개 여부를 바꾸지 못했습니다.'),
    })
    const remove = useConsoleMutation({
        mutationFn: () => deleteAsset(assetId),
        invalidate: driveKeys,
        refetchType: 'none',
        successMessage: '파일을 삭제했습니다.',
        toErrorMessage: createErrorReader('삭제하지 못했습니다.'),
        onSuccess: () => router.replace(listHref),
    })

    return { download, rename, move, changeVisibility, remove }
}
