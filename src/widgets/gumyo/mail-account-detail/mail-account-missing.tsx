import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { PageBarTrail } from '@shared/ui/page-bar-trail'

export type MailAccountMissingProps = { listHref: string }

export const MailAccountMissing: FC<MailAccountMissingProps> = ({ listHref }) => (
    <PageFrame
        back={{ href: listHref, label: '메일 계정 목록' }}
        trail={<PageBarTrail label='현재 위치' items={[{ label: '메일 계정', href: listHref }, { label: '없는 계정' }]} />}>
        <RecordMissing title='메일 계정을 찾을 수 없습니다' listHref={listHref} listLabel='목록으로' />
    </PageFrame>
)
