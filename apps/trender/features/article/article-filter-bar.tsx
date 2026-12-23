'use client'

import { Button } from '@sharpening/core/components/button'
import { NativeSelect } from '@sharpening/core/components/native-select'
import { SearchIcon } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { FC, FormEvent } from 'react'
import { useState } from 'react'
import { BarLink } from '@features/common/bar-link'
import { LANG_OPTIONS, PERIOD_OPTIONS } from '@lib/constants'

type FilterKey = 'q' | 'lang' | 'source' | 'period'

type ArticleFilterBarProps = { path: string; lang?: string; hasLang?: boolean; sources?: { value: string; label: string }[] }

export const ArticleFilterBar: FC<ArticleFilterBarProps> = ({ path, lang, hasLang = true, sources = [] }) => {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [keyword, setKeyword] = useState(searchParams.get('q') ?? '')

    const createHref = (changes: Partial<Record<FilterKey, string>>) => {
        const params = new URLSearchParams(searchParams.toString())
        Object.entries(changes).forEach(([key, value]) => (value ? params.set(key, value) : params.delete(key)))
        return `${path}?${params.toString()}`
    }

    const applyFilter = (changes: Partial<Record<FilterKey, string>>) => router.push(createHref(changes), { scroll: false })

    const handleSearch = (event: FormEvent) => {
        event.preventDefault()
        applyFilter({ q: keyword.trim() })
    }

    return (
        <>
            {hasLang && (
                <nav aria-label='언어' className='flex shrink-0'>
                    {LANG_OPTIONS.map((option) => (
                        <BarLink
                            key={option.value}
                            href={createHref({ lang: option.value, source: '' })}
                            scroll={false}
                            isActive={lang === option.value}>
                            {option.label}
                        </BarLink>
                    ))}
                </nav>
            )}
            <div className='flex shrink-0 items-center gap-1 border-e border-border px-1'>
                <NativeSelect
                    aria-label='기간'
                    className='w-24'
                    value={searchParams.get('period') ?? ''}
                    onChange={(event) => applyFilter({ period: event.target.value })}>
                    <option value=''>전체 기간</option>
                    {PERIOD_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </NativeSelect>
                {sources.length > 0 && (
                    <NativeSelect
                        aria-label='소스'
                        className='w-32'
                        value={searchParams.get('source') ?? ''}
                        onChange={(event) => applyFilter({ source: event.target.value })}>
                        <option value=''>모든 소스</option>
                        {sources.map((source) => (
                            <option key={source.value} value={source.value}>
                                {source.label}
                            </option>
                        ))}
                    </NativeSelect>
                )}
            </div>
            <form
                role='search'
                onSubmit={handleSearch}
                className='flex min-w-44 flex-1 items-stretch focus-within:ring-1 focus-within:ring-ring focus-within:ring-inset'>
                <input
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder='제목 검색'
                    aria-label='기사 검색'
                    className='min-w-0 flex-1 bg-transparent px-3 text-xs outline-none placeholder:text-muted-foreground'
                />
                <Button type='submit' variant='ghost' size='bar-icon' aria-label='검색'>
                    <SearchIcon className='size-4' />
                </Button>
            </form>
        </>
    )
}
