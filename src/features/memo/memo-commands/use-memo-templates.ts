'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { pageApi } from '@entities/memo/page/page.api'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { sortPages } from '@entities/memo/page/page-order'
import { createLastPosition, findNotesFolder, isMemoTemplate, isOwn } from '@entities/memo/page/page-tree'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'

/** Memos that others are made of. The hub copies them, because this device does not have every text. */
export const useMemoTemplates = () => {
    const t = useTranslations('memo')
    const store = useMemoStore()
    const { pages } = useMemoState()
    const getName = usePageName()
    const sendEverything = useSendEverything()

    const templates = sortPages(
        [...pages.values()].filter((page) => isMemoTemplate(page) && isOwn(page)),
        { field: 'title', direction: 'asc' },
        getName,
    )

    const showFailure = (message: string) => toast.error(store.getState().connection === 'online' ? message : t('template.needsConnection'))

    /** The memo stays as it is, and a copy of it becomes the template. */
    const saveAsTemplate = async (page: MemoPage) => {
        try {
            await sendEverything()
            const { id } = await pageApi.duplicate(page.id, crypto.randomUUID())
            await store.sync()
            store.change({ type: 'page.update', pageId: id, changes: { isTemplate: true } })
            toast.success(t('template.saved'), {
                action: { label: t('template.open'), onClick: () => void openHref(createPageHref(id, { type: 'templates' })) },
            })
        } catch {
            showFailure(t('template.failed'))
        }
    }

    /** Opens the new memo. `folderId` is `null` for the default folder. */
    const createFrom = async (template: MemoPage, folderId: string | null, view: MemoListView) => {
        try {
            await sendEverything()
            const state = store.getState()
            const parentId = folderId ?? findNotesFolder(state.pages)?.id ?? null
            const { id } = await pageApi.createFrom({
                id: crypto.randomUUID(),
                templateId: template.id,
                title: template.title,
                ...(parentId === null ? {} : { parentId, position: createLastPosition(state.pages, parentId) }),
            })
            await store.sync()
            openHref(createPageHref(id, view))
        } catch {
            showFailure(t('template.useFailed'))
        }
    }

    /** Returns the id of an empty one. */
    const createTemplate = () => {
        const id = crypto.randomUUID()
        const folder = findNotesFolder(pages)
        const place = folder === null ? {} : { parentId: folder.id, position: createLastPosition(pages, folder.id) }
        store.change({ type: 'page.create', page: { id, kind: 'page', title: '', isTemplate: true, ...place } })
        return id
    }

    const turnBack = ({ id: pageId }: MemoPage) => store.change({ type: 'page.update', pageId, changes: { isTemplate: false } })

    return { templates, saveAsTemplate, createFrom, createTemplate, turnBack }
}
