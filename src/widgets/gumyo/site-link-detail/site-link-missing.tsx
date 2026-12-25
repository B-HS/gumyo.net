import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { SITE_LINK_LIST_PATH } from '@widgets/gumyo/site-link-detail/site-link-path'

export const SiteLinkMissing: FC = () => (
    <PageFrame back={{ href: SITE_LINK_LIST_PATH, label: '링크 목록' }} title='링크'>
        <RecordMissing title='링크를 찾을 수 없습니다' listHref={SITE_LINK_LIST_PATH} listLabel='링크 목록' headingTag='h2' />
    </PageFrame>
)
