'use client'

import { PenLine } from 'lucide-react'
import type { FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { WRITE_PATH } from '@shared/blog/constants/article-path'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { BarButton } from '@shared/ui/bar-button'

const EDIT_PATH_PREFIX = '/edit/'

export const WriteCell: FC = () => {
    const pathname = useSitePathname()

    const isEditorPage = pathname === WRITE_PATH || pathname.startsWith(EDIT_PATH_PREFIX)

    const { status } = useViewer()

    if (status !== 'admin') return null

    return (
        <BarButton
            isCollapsible
            label='글쓰기'
            icon={<PenLine />}
            href={WRITE_PATH}
            isActive={isEditorPage}
            aria-current={isEditorPage ? 'page' : undefined}
            className='sm:*:px-2'
        />
    )
}
