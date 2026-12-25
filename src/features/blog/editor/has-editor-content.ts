import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'

export const hasEditorContent = ({ title, description }: Pick<EditorFormValues, 'title' | 'description'>) =>
    title.trim().length > 0 || description.trim().length > 0
