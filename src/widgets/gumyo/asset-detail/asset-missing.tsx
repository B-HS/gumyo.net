import type { FC } from 'react'
import { RecordMissingFrame } from '@features/gumyo/record-detail/record-missing-frame'
import { ASSET_LIST_PATH } from '@widgets/gumyo/asset-list/asset-list-query'

type AssetMissingProps = { listHref?: string }

export const AssetMissing: FC<AssetMissingProps> = ({ listHref = ASSET_LIST_PATH }) => (
    <RecordMissingFrame title='파일을 찾을 수 없습니다' sectionLabel='파일' missingLabel='없는 파일' listHref={listHref} listLabel='파일 목록' />
)
