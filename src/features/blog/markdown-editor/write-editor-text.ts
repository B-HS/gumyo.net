import { toEditorContent } from '@features/blog/markdown-editor/to-editor-content'

export const writeEditorText = (root: HTMLElement, text: string) => {
    root.textContent = toEditorContent(text)
}
