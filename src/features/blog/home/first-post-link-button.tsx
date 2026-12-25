import Link from 'next/link'
import { PenLine } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { WRITE_PATH } from '@shared/blog/constants/article-path'

export const FirstPostLinkButton: FC = () => (
    <Button asChild variant='outline' size='sm'>
        <Link href={WRITE_PATH}>
            <PenLine aria-hidden='true' />첫 글 쓰기
        </Link>
    </Button>
)
