import { ZERO_WIDTH_SPACE } from '@features/blog/markdown-editor/markdown-editor.constant'

export const readEditorText = (root: HTMLElement) => (root.textContent ?? '').replaceAll(ZERO_WIDTH_SPACE, '')
