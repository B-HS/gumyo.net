'use client'

import { Copy, Pencil, Printer } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { copyText } from '@shared/lib/copy-text'

type DocumentToolbarProps = { editHref: string }

const COPY_MESSAGES = { success: 'URLをコピーしました', error: 'URLをコピーできませんでした' }

export const DocumentToolbar: FC<DocumentToolbarProps> = ({ editHref }) => (
    <div className='flex flex-wrap items-center justify-end gap-2 print:hidden'>
        <Button asChild variant='outline'>
            <Link href={editHref} prefetch={false}>
                <Pencil aria-hidden='true' />
                編集
            </Link>
        </Button>
        <Button type='button' variant='outline' onClick={() => void copyText(window.location.href, COPY_MESSAGES)}>
            <Copy aria-hidden='true' />
            URL コピー
        </Button>
        <Button type='button' variant='outline' onClick={() => window.print()}>
            <Printer aria-hidden='true' />
            印刷 / PDF 保存
        </Button>
    </div>
)
