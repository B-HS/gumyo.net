import { type AnyExtension, Node, type NodeViewRenderer } from '@tiptap/core'
import type { Node as BodyNode } from '@tiptap/pm/model'
import { createBlockAttributes } from '@entities/memo/body/body-style'
import { pressCheckbox } from '@features/memo/body-editor/checklist-order'
import { createFoldToggle, isFoldedDecoration } from '@features/memo/body-editor/folded-headings'
import { TableFrame } from '@features/memo/table/table-frame'

export type BodyViewLabels = {
    getCheckbox: (text: string) => string
    getFold: (text: string, isFolded: boolean) => string
    getDetails: (isOpen: boolean) => string
}

export type BodyViews = BodyViewLabels & {
    card: NodeViewRenderer
    cardNames: readonly string[]
    inline: NodeViewRenderer
    inlineNames: readonly string[]
    synced: NodeViewRenderer
    callout: NodeViewRenderer
    tabs: NodeViewRenderer
    page: NodeViewRenderer
    code: NodeViewRenderer
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const CHECK_PATH = 'M20 6 9 17l-5-5'
const CHEVRON_PATH = 'm9 18 6-6-6-6'

const createIcon = (path: string) => {
    const icon = document.createElementNS(SVG_NAMESPACE, 'svg')
    icon.setAttribute('viewBox', '0 0 24 24')
    icon.setAttribute('aria-hidden', 'true')
    const line = document.createElementNS(SVG_NAMESPACE, 'path')
    line.setAttribute('d', path)
    icon.append(line)
    return icon
}

const createButton = (path: string, className: string) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = className
    button.contentEditable = 'false'
    button.append(createIcon(path))
    button.addEventListener('mousedown', (event) => event.preventDefault())
    return button
}

const STYLE_ATTRIBUTES = ['data-ink', 'data-paint', 'data-align', 'dir'] as const

const setBlockAttributes = (element: HTMLElement, { attrs }: BodyNode) => {
    if (typeof attrs.id === 'string') element.dataset.blockId = attrs.id
    const attributes = new Map(Object.entries(createBlockAttributes(attrs)))
    STYLE_ATTRIBUTES.forEach((name) => {
        const value = attributes.get(name)
        if (value === undefined) element.removeAttribute(name)
        else element.setAttribute(name, value)
    })
}

/** An item with its box. Checking it neither moves the cursor nor opens the keyboard of a phone. */
const createTaskItemView =
    ({ getCheckbox }: BodyViewLabels): NodeViewRenderer =>
    ({ node: firstNode, editor, getPos }) => {
        const dom = document.createElement('li')
        const box = createButton(CHECK_PATH, 'memo-checkbox')
        const contentDOM = document.createElement('div')
        const view = { node: firstNode }
        box.setAttribute('role', 'checkbox')
        dom.append(box, contentDOM)

        const draw = (node: BodyNode) => {
            view.node = node
            setBlockAttributes(dom, node)
            const isChecked = String(node.attrs.checked === true)
            dom.dataset.checked = isChecked
            box.setAttribute('aria-checked', isChecked)
            box.setAttribute('aria-label', getCheckbox(node.firstChild?.textContent ?? ''))
            box.disabled = !editor.isEditable
        }
        draw(firstNode)

        box.addEventListener('click', () => {
            const pos = getPos()
            if (pos === undefined || !editor.isEditable) return
            pressCheckbox(editor, pos)
        })

        return {
            dom,
            contentDOM,
            update: (node) => {
                if (node.type !== view.node.type) return false
                draw(node)
                return true
            },
            ignoreMutation: ({ type, target }) => type !== 'selection' && !contentDOM.contains(target),
        }
    }

const createHeadingView =
    ({ getFold }: BodyViewLabels): NodeViewRenderer =>
    ({ node: firstNode, editor, getPos, decorations: firstDecorations }) => {
        const dom = document.createElement('div')
        const fold = createButton(CHEVRON_PATH, 'memo-fold')
        const contentDOM = document.createElement(`h${Math.min(Number(firstNode.attrs.level) + 1, 6)}`)
        const view = { node: firstNode }
        dom.className = 'memo-heading'
        dom.append(fold, contentDOM)

        const draw = (node: BodyNode, isFolded: boolean) => {
            view.node = node
            setBlockAttributes(dom, node)
            dom.dataset.level = String(node.attrs.level)
            fold.setAttribute('aria-expanded', String(!isFolded))
            fold.setAttribute('aria-label', getFold(node.textContent, isFolded))
        }
        draw(firstNode, firstDecorations.some(isFoldedDecoration))

        fold.addEventListener('click', () => {
            const pos = getPos()
            const toggle = pos === undefined ? null : createFoldToggle(editor.state, pos)
            if (toggle !== null) editor.view.dispatch(toggle)
        })

        return {
            dom,
            contentDOM,
            update: (node, decorations) => {
                if (node.type !== view.node.type || node.attrs.level !== view.node.attrs.level) return false
                draw(node, decorations.some(isFoldedDecoration))
                return true
            },
            ignoreMutation: ({ type, target }) => type !== 'selection' && !contentDOM.contains(target),
        }
    }

/** Puts the parts of the editor that can be pressed onto the plain schema. */
export const addBodyViews = (
    extensions: readonly AnyExtension[],
    { card, cardNames, inline, inlineNames, synced, callout, tabs, page, code, ...labels }: BodyViews,
): AnyExtension[] => {
    const addView = (extension: AnyExtension) => {
        if (!(extension instanceof Node)) return extension
        if (cardNames.includes(extension.name)) return extension.extend({ addNodeView: () => card })
        if (inlineNames.includes(extension.name)) return extension.extend({ addNodeView: () => inline })
        switch (extension.name) {
            case 'taskItem':
                return extension.extend({ addNodeView: () => createTaskItemView(labels) })
            case 'heading':
                return extension.extend({ addNodeView: () => createHeadingView(labels) })
            case 'childPage':
            case 'pageLink':
                return extension.extend({ addNodeView: () => page })
            case 'codeBlock':
                return extension.extend({ addNodeView: () => code })
            case 'callout':
                return extension.extend({ addNodeView: () => callout })
            case 'tabList':
                return extension.extend({ addNodeView: () => tabs })
            case 'syncedBlock':
                return extension.extend({ addNodeView: () => synced })
            case 'table':
                return extension.configure({ View: TableFrame })
            case 'details':
                return extension.configure({
                    renderToggleButton: ({ element, isOpen }: { element: HTMLButtonElement; isOpen: boolean }) => {
                        element.className = 'memo-fold'
                        if (element.childElementCount === 0) element.append(createIcon(CHEVRON_PATH))
                        element.setAttribute('aria-label', labels.getDetails(isOpen))
                        element.setAttribute('aria-expanded', String(isOpen))
                    },
                })
            default:
                return extension
        }
    }
    return extensions.map(addView)
}
