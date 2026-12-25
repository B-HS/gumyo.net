import { getAssetDetail } from '@entities/drive/drive.api'
import { downloadUrl } from '@shared/lib/download-blob'

export const downloadAsset = async (assetId: number) => {
    const { url, originalName } = await getAssetDetail(assetId)
    downloadUrl(url, originalName)
}
