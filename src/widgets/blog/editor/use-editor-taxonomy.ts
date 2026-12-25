import { useState } from 'react'
import { toast } from 'sonner'
import { createCategoryAction } from '@entities/category/category.action'
import { createTagAction } from '@entities/tag/tag.action'
import type { TagItem } from '@entities/tag/tag.schema'
import { EDITOR_TOAST } from '@features/blog/editor/editor.constant'
import type { EditorCategoryOption, EditorSnapshot } from '@features/blog/editor/editor.type'
import { runServerAction } from '@shared/api/action-result'

type UseEditorTaxonomyProps = Pick<EditorSnapshot, 'categoryRefs' | 'tagRefs'> & {
    categories: readonly EditorCategoryOption[]
    tags: readonly TagItem[]
    onBeforeRevalidate: () => void
}

const EMPTY_POST_COUNT = 0

const mergeCategory = (options: readonly EditorCategoryOption[], { categoryId, category }: Omit<EditorCategoryOption, 'postCount'>) =>
    options.some((option) => option.categoryId === categoryId) ? options : [...options, { categoryId, category, postCount: EMPTY_POST_COUNT }]

const mergeTag = (options: readonly TagItem[], { tagId, tag }: Omit<TagItem, 'postCount'>) =>
    options.some((option) => option.tagId === tagId) ? options : [...options, { tagId, tag, postCount: EMPTY_POST_COUNT }]

/**
 * Categories and tags the editor offers, with the ones the post already uses. Adding a name that exists returns the existing entry,
 * so the caller has to skip an entry that is already selected.
 */
export const useEditorTaxonomy = ({ categories, tags, categoryRefs, tagRefs, onBeforeRevalidate }: UseEditorTaxonomyProps) => {
    const [categoryOptions, setCategoryOptions] = useState(() => categoryRefs.reduce(mergeCategory, categories))
    const [tagOptions, setTagOptions] = useState(() => tagRefs.reduce(mergeTag, tags))

    const addCategory = async (label: string) => {
        onBeforeRevalidate()
        const result = await runServerAction(() => createCategoryAction(label))
        if (!result.success) {
            toast.error(EDITOR_TOAST.CATEGORY_CREATE_FAILED)
            return null
        }

        const { categoryId, category } = result.data
        const existing = categoryOptions.find((option) => option.categoryId === categoryId)
        if (existing) return existing

        setCategoryOptions((current) => mergeCategory(current, { categoryId, category }))
        toast.success(EDITOR_TOAST.CATEGORY_CREATED)
        return { categoryId, category, postCount: EMPTY_POST_COUNT }
    }

    const addTag = async (label: string) => {
        onBeforeRevalidate()
        const result = await runServerAction(() => createTagAction(label))
        if (!result.success) {
            toast.error(EDITOR_TOAST.TAG_CREATE_FAILED)
            return null
        }

        const { tagId, tag } = result.data
        const existing = tagOptions.find((option) => option.tagId === tagId)
        if (existing) return existing

        setTagOptions((current) => mergeTag(current, { tagId, tag }))
        toast.success(EDITOR_TOAST.TAG_CREATED)
        return { tagId, tag, postCount: EMPTY_POST_COUNT }
    }

    return { categoryOptions, addCategory, tagOptions, addTag }
}
