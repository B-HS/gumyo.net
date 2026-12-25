import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { PageBarTrail } from '@shared/ui/page-bar-trail'

type UserMissingProps = { listHref: string }

export const UserMissing: FC<UserMissingProps> = ({ listHref }) => (
    <PageFrame
        back={{ href: listHref, label: '사용자 목록' }}
        trail={<PageBarTrail label='현재 위치' items={[{ label: '사용자', href: listHref }, { label: '없는 사용자' }]} />}>
        <RecordMissing title='사용자를 찾을 수 없습니다' listHref={listHref} listLabel='목록으로' />
    </PageFrame>
)
