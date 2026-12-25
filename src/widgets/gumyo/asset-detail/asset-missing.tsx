import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { ASSET_LIST_PATH } from '@widgets/gumyo/asset-list/asset-list-query'

type AssetMissingProps = { listHref?: string }

export const AssetMissing: FC<AssetMissingProps> = ({ listHref = ASSET_LIST_PATH }) => (
    <PageFrame
        back={{ href: listHref, label: '파일 목록' }}
        trail={<PageBarTrail label='현재 위치' items={[{ label: '파일', href: listHref }, { label: '없는 파일' }]} />}>
        <RecordMissing title='파일을 찾을 수 없습니다' listHref={listHref} listLabel='목록으로' />
    </PageFrame>
)
