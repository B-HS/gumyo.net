'use client'

import { Search, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type ChangeEvent, type CompositionEvent, type FC, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { InputGroup, InputGroupAddon } from '@sharpening/core/components/input-group'
import { Popover } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { focusFirstSearchItem, RecentSearchPopover } from '@features/mail/search-box/recent-search-popover'
import { PopoverAnchor } from '@shared/mail/ui/popover-anchor'

const SEARCH_DEBOUNCE_MS = 300

export type SearchBoxProps = {
    searchQuery?: string
    onSearch: (query: string, options?: { replace?: boolean }) => void
    recentSearches: string[]
    onRecentSearchAdd: (query: string) => void
    onRecentSearchRemove: (query: string) => void
    onRecentSearchesClear: () => void
    className?: string
}

/** Search input of the header. Typing searches after a short wait with `replace`, while Enter searches at once and is kept as a recent search. */
export const SearchBox: FC<SearchBoxProps> = ({
    searchQuery,
    onSearch,
    recentSearches,
    onRecentSearchAdd,
    onRecentSearchRemove,
    onRecentSearchesClear,
    className,
}) => {
    const t = useTranslations('mail')
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const isComposingRef = useRef(false)
    const inputRef = useRef<HTMLInputElement>(null)
    const recentListRef = useRef<HTMLUListElement>(null)
    const [searchValue, setSearchValue] = useState(searchQuery ?? '')
    const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery)
    const [pendingSearchQueries, setPendingSearchQueries] = useState<string[]>([])
    const [isRecentOpen, setIsRecentOpen] = useState(false)
    if (searchQuery !== prevSearchQuery) {
        setPrevSearchQuery(searchQuery)
        const echoIndex = pendingSearchQueries.indexOf(searchQuery ?? '')
        const isOwnSearchEcho = echoIndex !== -1
        setPendingSearchQueries(isOwnSearchEcho ? pendingSearchQueries.slice(echoIndex + 1) : [])
        if (!isOwnSearchEcho) setSearchValue(searchQuery ?? '')
    }

    const hasRecentSearches = recentSearches.length > 0

    const recordPendingSearch = (value: string) => setPendingSearchQueries((prev) => [...prev, value])

    const emitSearch = (value: string) => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        recordPendingSearch(value)
        onSearch(value)
    }

    const scheduleSearch = (value: string) => {
        if (value === '') {
            emitSearch('')
            return
        }
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            recordPendingSearch(value)
            onSearch(value, { replace: true })
        }, SEARCH_DEBOUNCE_MS)
    }

    const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value
        setSearchValue(value)
        if (isComposingRef.current) return
        scheduleSearch(value)
    }

    const handleCompositionStart = () => {
        isComposingRef.current = true
        if (debounceRef.current) clearTimeout(debounceRef.current)
    }

    const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
        isComposingRef.current = false
        scheduleSearch(event.currentTarget.value)
    }

    const handleSearchSubmit = (event: FormEvent) => {
        event.preventDefault()
        emitSearch(searchValue)
        onRecentSearchAdd(searchValue)
        setIsRecentOpen(false)
    }

    const handleClearSearch = () => {
        setSearchValue('')
        emitSearch('')
        setIsRecentOpen(false)
    }

    const handleSearchKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault()
            handleClearSearch()
            return
        }
        if (event.key === 'ArrowDown' && hasRecentSearches && !event.nativeEvent.isComposing) {
            event.preventDefault()
            setIsRecentOpen(true)
            focusFirstSearchItem(recentListRef.current)
            return
        }
        if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault()
    }

    const handleSelectRecent = (value: string) => {
        setSearchValue(value)
        emitSearch(value)
        onRecentSearchAdd(value)
        setIsRecentOpen(false)
    }

    const handleRecentLeave = () => {
        inputRef.current?.focus()
        setIsRecentOpen(false)
    }

    const handleFocus = () => {
        if (hasRecentSearches) setIsRecentOpen(true)
    }

    useEffect(() => {
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [])

    return (
        <div className={cn('flex min-w-0 items-center', className)}>
            <Popover open={isRecentOpen && hasRecentSearches} onOpenChange={setIsRecentOpen}>
                <PopoverAnchor asChild>
                    <form role='search' onSubmit={handleSearchSubmit} onKeyDown={handleSearchKeyDown} className='w-full max-w-2xl'>
                        <InputGroup className='h-8 focus-within:border-input has-[[data-slot=input]:focus-visible]:border-ring'>
                            <InputGroupAddon aria-hidden='true' className='bg-transparent pe-0 first:border-e-0'>
                                <Search />
                            </InputGroupAddon>
                            <Input
                                ref={inputRef}
                                placeholder={t('searchPlaceholder')}
                                aria-label={t('searchPlaceholder')}
                                value={searchValue}
                                onChange={handleSearchChange}
                                onCompositionStart={handleCompositionStart}
                                onCompositionEnd={handleCompositionEnd}
                                onFocus={handleFocus}
                                className='min-w-0 flex-1'
                            />
                            {searchValue && (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-xs'
                                    aria-label={t('search.clear')}
                                    onClick={handleClearSearch}
                                    className='my-auto me-1 text-muted-foreground'>
                                    <X aria-hidden='true' />
                                </Button>
                            )}
                        </InputGroup>
                    </form>
                </PopoverAnchor>
                {hasRecentSearches && (
                    <RecentSearchPopover
                        listRef={recentListRef}
                        items={recentSearches}
                        onSelect={handleSelectRecent}
                        onRemove={onRecentSearchRemove}
                        onClearAll={onRecentSearchesClear}
                        onLeave={handleRecentLeave}
                    />
                )}
            </Popover>
        </div>
    )
}
