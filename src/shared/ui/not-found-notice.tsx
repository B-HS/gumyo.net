import { SearchX } from 'lucide-react'
import type { FC } from 'react'
import { PageNotice, type PageNoticeProps } from '@shared/ui/page-notice'

export type NotFoundNoticeProps = Omit<PageNoticeProps, 'eyebrow' | 'media' | 'role'>

const NOT_FOUND_MARK = 'ERROR 404'

export const NotFoundNotice: FC<NotFoundNoticeProps> = (props) => <PageNotice {...props} eyebrow={NOT_FOUND_MARK} media={<SearchX />} />
