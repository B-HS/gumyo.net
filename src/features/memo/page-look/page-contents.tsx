'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { TableOfContents } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { ContentsBlock } from '@features/memo/body-layout/contents-block'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const MIN_HEADINGS = 2

const countHeadings = ({ state: { doc } }: Editor) => {
    const headings: string[] = []
    doc.descendants((node) => {
        if (node.type.name === 'heading' && node.textContent.trim() !== '') headings.push(node.textContent)
        return !node.isTextblock
    })
    return headings.length
}

/** The headings of a memo beside its text, which stay on the screen. Where there is no room for them they are behind a button. */
export const PageContents: FC<{ editor: Editor }> = ({ editor }) => {
    const t = useTranslations('memo')
    const count = useEditorState({ editor, selector: ({ editor: current }) => countHeadings(current) })
    if (count < MIN_HEADINGS) return null

    return (
        <aside data-slot='page-contents' aria-label={t('look.contents')} className='pointer-events-none absolute inset-y-0 end-0 z-10 print:hidden'>
            <div className='pointer-events-auto sticky top-3 me-3 max-md:top-16 @min-[66rem]:hidden'>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button type='button' variant='outline' size='icon-sm' aria-label={t('look.contents')} className='bg-card'>
                            <TableOfContents aria-hidden='true' />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align='end' aria-label={t('look.contents')} className='flex max-h-80 w-64 flex-col'>
                        <ScrollFrame contentClassName='p-3'>
                            <ContentsBlock editor={editor} />
                        </ScrollFrame>
                    </PopoverContent>
                </Popover>
            </div>
            <ScrollFrame
                className='pointer-events-auto sticky top-8 me-6 hidden max-h-[calc(100dvh-10rem)] w-48 border-s border-border @min-[66rem]:flex'
                contentClassName='ps-3'>
                <ContentsBlock editor={editor} />
            </ScrollFrame>
        </aside>
    )
}
