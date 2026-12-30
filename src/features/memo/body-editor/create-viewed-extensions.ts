import { ReactNodeViewRenderer } from '@tiptap/react'
import type { useTranslations } from 'next-intl'
import { BodyCard } from '@features/memo/body-editor/body-card'
import { BodyInline } from '@features/memo/body-editor/body-inline'
import { addBodyViews } from '@features/memo/body-editor/body-views'
import { BODY_CARD_NODES, BODY_INLINE_NODES } from '@features/memo/body-schema/body-nodes'
import { CodeBlock } from '@features/memo/code/code-block'
import { CalloutBlock } from '@features/memo/body-layout/callout-block'
import { TabsBlock } from '@features/memo/body-layout/tabs-block'
import { PageCard } from '@features/memo/embedded-database/page-card'
import { SyncedBlock } from '@features/memo/synced-block/synced-block'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const PAGE_NAMES: readonly string[] = ['childPage', 'pageLink']
const CARD_NAMES: readonly string[] = BODY_CARD_NODES.map(({ name }) => name).filter((name) => !PAGE_NAMES.includes(name))
/** What the editor does itself with a block that it can choose. */
const EDITOR_EVENTS: readonly string[] = ['mousedown', 'copy', 'cut', 'paste', 'drop']
const INLINE_NAMES: readonly string[] = BODY_INLINE_NODES.map(({ name }) => name)

/** What happens on the parts of a block that hold no text is for these parts alone. */
const isBesideContent = ({ event: { target } }: { event: Event }) => target instanceof Element && target.closest('[contenteditable=false]') !== null

/** The schema of a body with everything that can be pressed in it. */
export const createViewedExtensions = (t: ReturnType<typeof useTranslations<'memo'>>) =>
    addBodyViews(BODY_SCHEMA_EXTENSIONS, {
        getCheckbox: (text) => t('checked', { text: text || t('checkedEmpty') }),
        getFold: (text, isFolded) => t(isFolded ? 'foldOpen' : 'foldClose', { text: text || t('blockName.heading1') }),
        getDetails: (isOpen) => t(isOpen ? 'detailsClose' : 'detailsOpen'),
        card: ReactNodeViewRenderer(BodyCard),
        cardNames: CARD_NAMES,
        page: ReactNodeViewRenderer(PageCard, {
            stopEvent: ({ event: { target, type } }) =>
                (target instanceof Element && target.closest('[data-slot=embedded-database]') !== null) ||
                !(EDITOR_EVENTS.includes(type) || type.startsWith('drag')),
        }),
        callout: ReactNodeViewRenderer(CalloutBlock, { stopEvent: isBesideContent }),
        code: ReactNodeViewRenderer(CodeBlock, { stopEvent: isBesideContent }),
        tabs: ReactNodeViewRenderer(TabsBlock, { stopEvent: isBesideContent }),
        inline: ReactNodeViewRenderer(BodyInline),
        inlineNames: INLINE_NAMES,
        synced: ReactNodeViewRenderer(SyncedBlock, {
            stopEvent: ({ event: { target } }) =>
                !(
                    target instanceof Element &&
                    target.closest('[data-slot=synced-block], [data-node-view-content]')?.matches('[data-node-view-content]')
                ),
        }),
    })
