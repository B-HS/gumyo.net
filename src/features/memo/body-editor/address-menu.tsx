'use client'

import type { Editor } from '@tiptap/core'
import { AppWindow, Bookmark, Heading, Link2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { createEmbedSource } from '@entities/memo/body/embed-source'
import { insertBlocks } from '@features/memo/attachment/insert-blocks'
import { readBookmark } from '@features/memo/attachment/read-bookmark'
import { CursorMenu, type CursorQuery } from '@features/memo/body-editor/cursor-menu'
import { forgetAddress, readAddressQuery, readPastedAddress } from '@features/memo/body-editor/pasted-address'
import { replaceText } from '@features/memo/body-editor/replace-text'
import { APP_PATH } from '@shared/memo/constants/site'
import type { KeyHandler } from '@shared/ui/typing-menu'

type AddressMenuProps = { editor: Editor; keyHandlerRef: RefObject<KeyHandler | null> }

const MEMO_ADDRESS = new RegExp(`^${APP_PATH}/p/([\\w-]+)(?:#([\\w-]+))?$`)

/** Writes the title over the address, wherever it stands by now. Whoever has changed it meanwhile keeps the change. */
const replaceAddress = ({ state, view, isDestroyed }: Editor, href: string, title: string) => {
    if (isDestroyed || title === '') return
    const place = { pos: -1 }
    state.doc.descendants((node, pos) => {
        if (node.isText && node.text === href && node.marks.some(({ attrs }) => attrs.href === href)) place.pos = pos
        return true
    })
    if (place.pos !== -1) view.dispatch(replaceText(state.tr, { from: place.pos, to: place.pos + href.length }, title))
}

/** What an address that was just pasted can become. The site is asked only when the user wants its title. */
export const AddressMenu: FC<AddressMenuProps> = ({ editor, keyHandlerRef }) => {
    const t = useTranslations('memo')

    const listItems = () => {
        const href = readPastedAddress(editor.state)?.href ?? ''
        const isMemo = MEMO_ADDRESS.test(href)
        return [
            { id: 'link', label: t('address.link'), Icon: Link2 },
            { id: 'named', label: t(isMemo ? 'address.memo' : 'address.named'), Icon: Heading },
            ...(createEmbedSource(href) === null ? [] : [{ id: 'embed', label: t('address.embed'), Icon: AppWindow }]),
            ...(isMemo ? [] : [{ id: 'bookmark', label: t('address.bookmark'), Icon: Bookmark }]),
        ]
    }

    const handleSelect = async (id: string, { from, to }: CursorQuery) => {
        const href = readPastedAddress(editor.state)?.href
        forgetAddress(editor)
        if (href === undefined || id === 'link') return
        const [, pageId, blockId = null] = MEMO_ADDRESS.exec(href) ?? []
        if (pageId !== undefined) {
            editor.chain().focus().insertContentAt({ from, to }, { type: 'pageMention', attrs: { pageId, blockId } }).run()
            return
        }
        if (id === 'bookmark' || id === 'embed') {
            editor.chain().focus().deleteRange({ from, to }).run()
            insertBlocks(editor, [id === 'embed' ? { type: 'embed', attrs: { url: href } } : { type: 'bookmark', attrs: await readBookmark(href) }])
            return
        }
        const { title } = await readBookmark(href)
        replaceAddress(editor, href, title ?? '')
    }

    return (
        <CursorMenu
            editor={editor}
            label={t('address.title')}
            keyHandlerRef={keyHandlerRef}
            readQuery={readAddressQuery}
            listItems={listItems}
            onSelect={(id, query) => void handleSelect(id, query)}
        />
    )
}
