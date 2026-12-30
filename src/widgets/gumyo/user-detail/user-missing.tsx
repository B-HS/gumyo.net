import type { FC } from 'react'
import { RecordMissingFrame } from '@features/gumyo/record-detail/record-missing-frame'

type UserMissingProps = { listHref: string }

export const UserMissing: FC<UserMissingProps> = ({ listHref }) => (
    <RecordMissingFrame
        title='사용자를 찾을 수 없습니다'
        sectionLabel='사용자'
        missingLabel='없는 사용자'
        listHref={listHref}
        listLabel='사용자 목록'
    />
)
