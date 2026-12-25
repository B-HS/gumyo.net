'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'
import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import { serializeKle } from '@entities/keyboard-studio/kle/serialize'
import { decodeShareFragment, SHARE_FRAGMENT_PREFIX } from '@entities/keyboard-studio/kle/share-link'
import { createStudioDocument, loadText } from '@entities/keyboard-studio/kle/studio-document'
import type { StudioStore } from '@widgets/keyboard-studio/studio/create-studio-store'

const takeShareFragment = () => {
    const { hash, pathname, search } = window.location
    if (!hash.startsWith(SHARE_FRAGMENT_PREFIX)) return null
    window.history.replaceState(null, '', `${pathname}${search}`)
    return hash.slice(SHARE_FRAGMENT_PREFIX.length)
}

const openShareLink = (store: StudioStore, { isUndoable }: { isUndoable: boolean }) => {
    const fragment = takeShareFragment()
    if (fragment === null) return

    const decoded = decodeShareFragment(fragment)
    if (!decoded.ok) {
        toast.error('Share link could not be loaded', { description: decoded.error })
        return
    }

    const rawJson = formatKleJson(serializeKle(decoded.keyboard))
    store.update((current) =>
        isUndoable ? loadText(current, rawJson) : { ...createStudioDocument(rawJson), viewResetToken: current.viewResetToken + 1 },
    )
    toast.success('Layout loaded from share link')
}

/** Opens the layout of a `#share=` address and removes it from the address. Only a link opened later can be undone. */
export const useShareLink = (store: StudioStore) => {
    useEffect(() => {
        const handleHashChange = () => openShareLink(store, { isUndoable: true })

        openShareLink(store, { isUndoable: false })
        window.addEventListener('hashchange', handleHashChange)
        return () => window.removeEventListener('hashchange', handleHashChange)
    }, [store])
}
