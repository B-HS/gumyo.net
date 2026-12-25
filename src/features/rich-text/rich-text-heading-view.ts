import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import { getRichTextHeading } from '@features/rich-text/get-rich-text-heading'
import type { RichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import { RICH_TEXT_NODE_TYPE } from '@shared/lib/rich-text/rich-text.constant'

/**
 * Renders headings inside the editor with the tag and `data-level` the published post uses, so both share one typography.
 * The stored document and the clipboard output keep the schema's own heading levels.
 */
export const createRichTextHeadingView = (headingTags: RichTextPolicy['headingTags']) =>
    Extension.create({
        name: 'richTextHeadingView',
        addProseMirrorPlugins: () => [
            new Plugin({
                props: {
                    nodeViews: {
                        [RICH_TEXT_NODE_TYPE.HEADING]: (node) => {
                            const { tag, level } = getRichTextHeading(headingTags, node.attrs.level)
                            const heading = document.createElement(tag)
                            heading.dataset.level = String(level)

                            return { dom: heading, contentDOM: heading }
                        },
                    },
                },
            }),
        ],
    })
