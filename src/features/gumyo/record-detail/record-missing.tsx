import { SearchX } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { PageNotice, type PageNoticeProps } from '@shared/ui/page-notice'

export type RecordMissingProps = Pick<PageNoticeProps, 'headingTag'> & {
    title: string
    description?: string
    listHref: string
    listLabel: string
}

export const RecordMissing: FC<RecordMissingProps> = ({
    title,
    description = '삭제되었거나 주소가 잘못되었습니다.',
    listHref,
    listLabel,
    headingTag = 'h1',
}) => (
    <PageNotice title={title} description={description} media={<SearchX />} headingTag={headingTag}>
        <Button asChild variant='outline' size='sm'>
            <Link href={listHref}>{listLabel}</Link>
        </Button>
    </PageNotice>
)
