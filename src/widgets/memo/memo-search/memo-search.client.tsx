'use client'

import { useQuery } from '@tanstack/react-query'
import { ChevronDown, FileText, Folder, FolderPlus, Lock, Search, SlidersHorizontal, SquarePen, Table2, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type ReactNode, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { Kbd } from '@sharpening/core/components/kbd'
import type { MemoCondition } from '@entities/memo/filter/filter.schema'
import { getPageHref } from '@entities/memo/page/page-href'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { findFolderOf, findPlaceOf, isDatabase } from '@entities/memo/page/page-tree'
import { createSort, sortPages } from '@entities/memo/page/page-order'
import { MEMO_SORT_FIELDS } from '@entities/memo/settings/settings.schema'
import { parseSearch } from '@entities/memo/search/parse-search'
import { memoSearchQueryOptions } from '@entities/memo/search/search.query'
import { searchPlaces, searchPages } from '@entities/memo/search/search-pages'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useConditionLabel } from '@features/memo/memo-condition/use-condition-label'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { SearchCommand, SearchRow } from '@features/memo/search-row/search-row'
import { useDebounce } from '@shared/hooks/use-debounce'
import { useIsMacPlatform } from '@shared/hooks/use-is-mac-platform'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useToday } from '@shared/hooks/use-today'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { createListHref, createPageHref } from '@shared/memo/lib/memo-route'
import { ConditionBar } from '@shared/ui/condition-bar'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'
import { CountText } from '@shared/ui/count-text'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type MemoSearchProps = { isOpen: boolean; onOpenChange: (isOpen: boolean) => void; onDialogOpen: (dialog: MemoDialog) => void }

type SearchCommandEntry = { id: string; label: string; icon: ReactNode; shortcut?: string; run: () => void }

const SEARCH_ORDERS = ['fit', ...MEMO_SORT_FIELDS] as const

type SearchOrder = (typeof SEARCH_ORDERS)[number]

const QUERY_DELAY_MS = 250
const RECENT_COUNT = 10
const NEW_MEMO_ID = 'create-memo'
const SMART_FOLDER_ID = 'smart-folder'
/** They take what was typed, so they stay whatever it is. */
const FIXED_COMMANDS: readonly string[] = [NEW_MEMO_ID, SMART_FOLDER_ID]
const NEW_MEMO_KEY = 'n'
const NEW_MEMO_SHORTCUT = { mac: '⌥N', others: 'Alt+N' } as const

/** Finds memos and folders, and runs commands. What this device knows shows at once, and what the hub finds in the texts follows. */
export const MemoSearch: FC<MemoSearchProps> = ({ isOpen, onOpenChange, onDialogOpen }) => (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent
            hasCloseButton={false}
            className='top-24 bottom-auto my-0 max-h-[calc(100dvh-8rem)] max-w-2xl max-md:top-4 max-md:max-h-[calc(100dvh-2rem)]'>
            <SearchPanel onClose={() => onOpenChange(false)} onDialogOpen={onDialogOpen} />
        </DialogContent>
    </Dialog>
)

const SearchPanel: FC<{ onClose: () => void; onDialogOpen: (dialog: MemoDialog) => void }> = ({ onClose, onDialogOpen }) => {
    const listId = useId()
    const [text, setText] = useState('')
    const [keptTexts, setKeptTexts] = useState<readonly string[]>([])
    const [activeIndex, setActiveIndex] = useState(0)
    const [order, setOrder] = useState<SearchOrder>('fit')

    const t = useTranslations('memo')
    const { pages, connection, settings } = useMemoState()
    const { createMemo } = useMemoCommands()
    const getName = usePageName()
    const getConditionLabel = useConditionLabel()
    const today = useToday() ?? ''
    const isMac = useIsMacPlatform()

    const { words, phrases } = parseSearch(text, today, keptTexts)
    const conditions = phrases.map(({ condition }) => condition)
    const textConditions = words
        .split(' ')
        .filter(Boolean)
        .map((word): MemoCondition => ({ field: 'text', operator: 'contains', value: word }))
    const isEmpty = words === '' && conditions.length === 0
    const request = useDebounce(JSON.stringify({ words, conditions }), QUERY_DELAY_MS)
    const asked: { words: string; conditions: readonly MemoCondition[] } = JSON.parse(request)
    const sort = order === 'fit' ? null : createSort(order)
    const { data, isFetching, isError } = useQuery({
        ...memoSearchQueryOptions(asked.words, { match: 'all', conditions: asked.conditions }, sort),
        enabled: connection === 'online' && (asked.words !== '' || asked.conditions.length > 0),
    })

    const local = searchPages(pages, { words, conditions, calendar: { today, weekStartsOn: settings.weekStartsOn }, getName })
    const isAnswered = data !== undefined && request === JSON.stringify({ words, conditions })
    const found = isAnswered && !isEmpty ? data.items : []
    const foundIds = new Set(found.map(({ id }) => id))
    const fitting = isEmpty
        ? local.slice(0, RECENT_COUNT).map((page) => ({ page, excerpt: undefined }))
        : [
              ...found.map(({ excerpt, ...page }) => ({ page: pages.get(page.id) ?? page, excerpt })),
              ...local.filter(({ id }) => !foundIds.has(id)).map((page) => ({ page, excerpt: undefined })),
          ]
    const getSorted = () => {
        if (sort === null || isEmpty) return fitting
        const byId = new Map(fitting.map((entry) => [entry.page.id, entry]))
        return sortPages(
            fitting.map(({ page }) => page),
            sort,
            getName,
        ).flatMap(({ id }) => byId.get(id) ?? [])
    }
    const memos = getSorted()
    const places = conditions.length === 0 ? searchPlaces(pages, words, getName) : []

    const allCommands: readonly SearchCommandEntry[] = [
        {
            id: NEW_MEMO_ID,
            label: words === '' ? t('createMemo') : t('searchCreate', { words }),
            icon: <SquarePen />,
            shortcut: isMac ? NEW_MEMO_SHORTCUT.mac : NEW_MEMO_SHORTCUT.others,
            run: () => openHref(createPageHref(createMemo(null, words), { type: 'all' })),
        },
        {
            id: SMART_FOLDER_ID,
            label: t(isEmpty ? 'smartFolderCreate' : 'smartFolderSave'),
            icon: <SlidersHorizontal />,
            run: () =>
                onDialogOpen({
                    type: 'smart-folder',
                    folder: null,
                    draft: { name: text.trim().slice(0, TITLE_MAX_LENGTH), filter: { match: 'all', conditions: [...conditions, ...textConditions] } },
                }),
        },
        { id: 'create-folder', label: t('createFolder'), icon: <FolderPlus />, run: () => onDialogOpen({ type: 'create-folder', parentId: null }) },
        {
            id: 'create-database',
            label: t('database.create'),
            icon: <Table2 />,
            run: () => onDialogOpen({ type: 'create-database', parentId: null }),
        },
        { id: 'all', label: t('allMemos'), icon: <FileText />, run: () => openHref(createListHref({ type: 'all' })) },
        { id: 'trash', label: t('trash'), icon: <Trash2 />, run: () => openHref(createListHref({ type: 'trash' })) },
    ]
    const commands = allCommands.filter(({ id, label }) => FIXED_COMMANDS.includes(id) || label.toLowerCase().includes(words.toLowerCase()))

    const openPage = (page: MemoPage) => {
        const folder = findFolderOf(pages, page)
        openHref(getPageHref(page, folder === null ? { type: 'all' } : { type: 'folder', folderId: folder.id }))
    }

    const options = [
        ...places.map((place) => ({ id: place.id, run: () => void openHref(getPageHref(place)) })),
        ...memos.map(({ page }) => ({ id: page.id, run: () => openPage(page) })),
        ...commands,
    ]
    const safeIndex = Math.min(activeIndex, options.length - 1)
    const readOptionId = (id: string) => `${listId}-${id}`

    const createOptionProps = (id: string) => {
        const index = options.findIndex((option) => option.id === id)
        return { id: readOptionId(id), isActive: index === safeIndex, onHover: () => setActiveIndex(index), onSelect: () => select(index) }
    }

    const select = (index: number) => {
        onClose()
        options[index]?.run()
    }

    const moveActive = (step: number) => {
        const next = (safeIndex + step + options.length) % options.length
        setActiveIndex(next)
        document.getElementById(readOptionId(options[next]?.id ?? ''))?.scrollIntoView({ block: 'nearest' })
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            moveActive(event.key === 'ArrowDown' ? 1 : -1)
        }
        if (isConfirmEnter(event)) {
            event.preventDefault()
            select(safeIndex)
        }
    }

    useKeyboardShortcut([
        {
            key: NEW_MEMO_KEY,
            hasAlt: true,
            isAllowedInEditable: true,
            onTrigger: () => select(options.findIndex(({ id }) => id === NEW_MEMO_ID)),
        },
    ])

    const isLocalOnly = connection !== 'online' || isError
    const getOrderName = (value: SearchOrder) => t(value === 'fit' ? 'searchSortFit' : `sortField.${value}`)
    const getNote = () => {
        if (isLocalOnly) return t('searchLocalOnly')
        return isFetching && !isAnswered ? t('searching') : null
    }
    const note = getNote()
    const count = (
        <span className='flex items-center gap-2'>
            {note === null ? null : <span className='text-2xs leading-normal text-muted-foreground'>{note}</span>}
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                    <Button type='button' variant='ghost' size='xs' aria-label={`${t('searchSort')}: ${getOrderName(order)}`}>
                        {getOrderName(order)}
                        <ChevronDown aria-hidden='true' />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                    <RadioMenuGroup
                        aria-label={t('searchSort')}
                        value={order}
                        options={SEARCH_ORDERS.map((value) => ({ value, label: getOrderName(value) }))}
                        onChange={(next) => {
                            setOrder(next)
                            setActiveIndex(0)
                        }}
                    />
                </DropdownMenuContent>
            </DropdownMenu>
            <CountText label={t('searchFound')} value={memos.length} unit={t('searchFoundUnit')} />
        </span>
    )

    return (
        <>
            <DialogTitle className='sr-only'>{t('search')}</DialogTitle>
            <DialogDescription className='sr-only'>{t('searchDescription')}</DialogDescription>
            <div className='flex h-sub-bar shrink-0 items-center gap-2 border-b border-border px-3.5 focus-within:border-ring'>
                <Search aria-hidden='true' className='block size-3.5 shrink-0 text-muted-foreground' />
                <input
                    role='combobox'
                    aria-expanded='true'
                    aria-controls={listId}
                    aria-activedescendant={options[safeIndex] ? readOptionId(options[safeIndex].id) : undefined}
                    aria-label={t('search')}
                    autoComplete='off'
                    enterKeyHint='go'
                    value={text}
                    placeholder={t('searchPlaceholder')}
                    onChange={(event) => {
                        setText(event.target.value)
                        setActiveIndex(0)
                    }}
                    onKeyDown={handleKeyDown}
                    className='h-full min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground pointer-coarse:text-base'
                />
                <Kbd className='pointer-coarse:hidden'>ESC</Kbd>
            </div>
            {phrases.length > 0 ? (
                <ConditionBar
                    labels={{ list: t('searchConditions'), remove: t('searchConditionRemove', { name: '{name}' }), reset: t('searchConditionReset') }}
                    items={phrases.map(({ text: phrase, condition }) => ({
                        id: phrase,
                        label: getConditionLabel(condition),
                        name: getConditionLabel(condition),
                        onRemove: () => setKeptTexts([...keptTexts, phrase]),
                    }))}
                    result={count}
                    onReset={() => setKeptTexts([...keptTexts, ...phrases.map(({ text: phrase }) => phrase)])}
                />
            ) : (
                <div role='status' className='flex h-8 shrink-0 items-center justify-end border-b border-border bg-muted/20 px-3.5'>
                    {isEmpty ? <span className='me-auto text-2xs leading-normal text-muted-foreground'>{t('searchRecent')}</span> : count}
                </div>
            )}
            <ScrollFrame id={listId} role='listbox' aria-label={t('search')} tabIndex={-1} className='max-h-[60dvh]' viewportClassName='outline-none'>
                {places.map((place) => (
                    <SearchRow
                        key={place.id}
                        {...createOptionProps(place.id)}
                        icon={<PageIcon icon={place.icon} fallback={isDatabase(place) ? Table2 : Folder} />}
                        title={getName(place)}
                        place={t(isDatabase(place) ? 'database.label' : 'folders')}
                        today={today}
                        words={words}
                    />
                ))}
                {memos.map(({ page, excerpt }) => {
                    const place = findPlaceOf(pages, page)
                    return (
                        <SearchRow
                            key={page.id}
                            {...createOptionProps(page.id)}
                            icon={page.encryption === null ? <PageIcon icon={page.icon} fallback={FileText} /> : <Lock aria-hidden='true' />}
                            title={getName(page)}
                            place={place === null ? undefined : getName(place)}
                            text={page.encryption === null ? (excerpt ?? page.snippet) || t('bodyEmpty') : t('lock.preview')}
                            time={page.updatedAt}
                            today={today}
                            words={words}
                        />
                    )
                })}
                {memos.length + places.length === 0 ? (
                    <p className='border-b border-border py-10 text-center text-xs text-muted-foreground'>{t('searchNothing')}</p>
                ) : null}
                <div role='group' aria-label={t('searchCommands')} className='flex flex-col p-1'>
                    <p aria-hidden='true' className='px-2 py-1 text-2xs font-medium text-muted-foreground'>
                        {t('searchCommands')}
                    </p>
                    {commands.map(({ id, label, icon, shortcut }) => (
                        <SearchCommand key={id} {...createOptionProps(id)} icon={icon} label={label} shortcut={shortcut} />
                    ))}
                </div>
            </ScrollFrame>
            <div className='flex h-9 shrink-0 items-center gap-4 border-t border-border bg-muted/35 px-3.5 text-2xs text-muted-foreground pointer-coarse:hidden'>
                <span className='flex items-center gap-1.5'>
                    <Kbd>↑↓</Kbd>
                    {t('searchChoose')}
                </span>
                <span className='flex items-center gap-1.5'>
                    <Kbd>↵</Kbd>
                    {t('searchOpen')}
                </span>
            </div>
        </>
    )
}
