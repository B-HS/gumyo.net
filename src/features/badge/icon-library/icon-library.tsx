'use client'

import { type FC, type Ref, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'
import { revealFocusedCell } from '@shared/ui/cell-focus'
import { EmptyState } from '@shared/ui/empty-state'
import { LineGrid } from '@shared/ui/line-grid'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SectionBar } from '@shared/ui/section-bar'

type IconLibraryProps = { onAdd: (icon: string) => void; searchRef?: Ref<HTMLInputElement> }

const GRID_CLASS = [
    'auto-cols-[4.75rem] grid-flow-col grid-cols-none',
    'min-[680px]:auto-cols-auto min-[680px]:grid-flow-row min-[680px]:grid-cols-6',
    'min-[1100px]:grid-cols-3',
].join(' ')

export const IconLibrary: FC<IconLibraryProps> = ({ onAdd, searchRef }) => {
    const [keyword, setKeyword] = useState('')

    const searchText = keyword.trim().toLowerCase()
    const icons = ICON_OPTIONS.filter(({ label }) => label.toLowerCase().includes(searchText))

    return (
        <section aria-label='Add a badge'>
            <SectionBar title='Add a badge' count={icons.length} countUnit={icons.length === 1 ? ' icon' : ' icons'} />
            <div className='border-b border-border p-2'>
                <Input
                    ref={searchRef}
                    type='search'
                    aria-label='Find an icon'
                    placeholder='Find an icon'
                    autoComplete='off'
                    spellCheck={false}
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    className='appearance-none [&::-webkit-search-cancel-button]:hidden'
                />
            </div>
            <div role='status'>
                {icons.length === 0 ? <EmptyState size='inline' title='No icons found' description='Try another name.' className='min-h-18' /> : null}
            </div>
            {icons.length > 0 ? (
                <ScrollFrame orientation='horizontal' onFocus={revealFocusedCell}>
                    <LineGrid
                        frameClassName='border-border bg-card max-[679px]:w-max max-[679px]:min-w-full min-[680px]:border-b'
                        className={GRID_CLASS}>
                        {icons.map(({ value, label }) => (
                            <li key={value} className='min-w-0'>
                                <button
                                    type='button'
                                    onClick={() => onAdd(value)}
                                    className='flex h-18 w-full flex-col items-center justify-center gap-2 px-1 text-2xs text-muted-foreground outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                                    <img
                                        src={`/static/icon/${value}.svg`}
                                        alt=''
                                        width={22}
                                        height={22}
                                        className='size-5.5 rounded-[var(--sp-radius-control)] bg-white p-0.5'
                                    />
                                    <span className='max-w-full truncate'>{label}</span>
                                </button>
                            </li>
                        ))}
                    </LineGrid>
                </ScrollFrame>
            ) : null}
        </section>
    )
}
