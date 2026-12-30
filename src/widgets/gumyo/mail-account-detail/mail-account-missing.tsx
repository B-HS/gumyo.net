import type { FC } from 'react'
import { RecordMissingFrame } from '@features/gumyo/record-detail/record-missing-frame'

export type MailAccountMissingProps = { listHref: string }

export const MailAccountMissing: FC<MailAccountMissingProps> = ({ listHref }) => (
    <RecordMissingFrame
        title='메일 계정을 찾을 수 없습니다'
        sectionLabel='메일 계정'
        missingLabel='없는 계정'
        listHref={listHref}
        listLabel='메일 계정 목록'
    />
)
