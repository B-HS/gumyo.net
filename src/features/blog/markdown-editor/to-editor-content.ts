import { ZERO_WIDTH_SPACE } from '@features/blog/markdown-editor/markdown-editor.constant'

export const toEditorContent = (text: string) => (text.endsWith('\n') ? `${text}${ZERO_WIDTH_SPACE}` : text)
