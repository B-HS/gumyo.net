'use client'

import { useTranslations } from 'next-intl'
import { useViewName } from '@features/memo/database/use-view-name'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useTagsTitle } from '@features/memo/tag-filter/use-tags-title'
import { type MemoListView, parseMemoRoute } from '@shared/memo/lib/memo-route'

const APP_ORIGIN = 'https://memo'

/** What a screen of the app is called by its address. `null` for one whose page or view is gone. */
export const useAddressName = () => {
    const t = useTranslations('memo')
    const { pages, views } = useMemoState()
    const getName = usePageName()
    const getViewName = useViewName()
    const getTagsTitle = useTagsTitle()

    const nameView = (view: MemoListView) => {
        if (view.type === 'tags') return getTagsTitle(view)
        if (view.type === 'all') return t('allMemos')
        if (view.type !== 'folder') return t(view.type)
        const folder = pages.get(view.folderId)
        return folder === undefined || folder.trashedAt !== null ? null : getName(folder)
    }

    return (href: string) => {
        const { pathname, searchParams } = new URL(href, APP_ORIGIN)
        const route = parseMemoRoute(pathname, searchParams)
        if (route === null) return null
        if (route.type === 'list') return nameView(route.view)
        if (route.type === 'start') return t('home.title')
        if (route.type === 'library') {
            const { kind, words } = route.library
            return [t('library.title'), kind === 'all' ? '' : t(`library.kind.${kind}`), words].filter((part) => part !== '').join(' · ')
        }
        if (route.type !== 'page') return null
        const page = pages.get(route.pageId)
        const view = route.viewId === null ? undefined : views.get(route.viewId)
        if (page === undefined || page.trashedAt !== null || (route.viewId !== null && view === undefined)) return null
        return view === undefined ? getName(page) : `${getName(page)} · ${getViewName(view)}`
    }
}
