'use client'

import Link from 'next/link'
import type { FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { BarSheet } from '@shared/ui/bar-sheet'
import { FactList, type FactListItem } from '@shared/ui/fact-list'

export type QuickViewProps = PropsWithChildren<{
    isOpen: boolean
    title: string
    /** Tells a screen reader what the panel shows. */
    description: string
    items: readonly FactListItem[]
    /** Address of the detail screen, if there is one. */
    href?: string
    onOpenChange: (isOpen: boolean) => void
}>

/** Side panel with the values of one row. `children` is for longer text below them, not for tables or forms. */
export const QuickView: FC<QuickViewProps> = ({ isOpen, title, description, items, href, onOpenChange, children }) => (
    <BarSheet
        isOpen={isOpen}
        size='detail'
        title={title}
        description={description}
        closeLabel='닫기'
        onOpenChange={onOpenChange}
        footer={
            href ? (
                <Button asChild size='bar' className='flex-1'>
                    <Link href={href}>전체 보기</Link>
                </Button>
            ) : undefined
        }>
        <div className='shrink-0 border-b border-border'>
            <FactList variant='rail' items={items} />
        </div>
        {children}
    </BarSheet>
)
