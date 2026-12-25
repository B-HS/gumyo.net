'use client'

import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { createCategoryAction, renameCategoryAction } from '@entities/category/category.action'
import { CATEGORY_ERROR_CODE, CATEGORY_NAME_MAX_LENGTH } from '@entities/category/category.schema'
import { createTagAction, renameTagAction } from '@entities/tag/tag.action'
import { TAG_ERROR_CODE, TAG_NAME_MAX_LENGTH } from '@entities/tag/tag.schema'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { TAXONOMY_KIND_LABEL, type TaxonomyRow } from '@widgets/gumyo/taxonomy-list/taxonomy-row'
import { useTaxonomyMutation } from '@widgets/gumyo/taxonomy-list/use-taxonomy-mutation'

type TaxonomyNameDialogProps = {
    kind: TaxonomyRow['kind']
    /** Row to rename. Without it the dialog adds one. */
    row?: TaxonomyRow
    /** Every row of the page, whatever its conditions. */
    rows: readonly TaxonomyRow[]
    open: boolean
    onOpenChange: (open: boolean) => void
}

const DUPLICATE_MESSAGE = '이미 있는 이름입니다.'
const DUPLICATE_MESSAGE_BY_CODE = { [CATEGORY_ERROR_CODE.DUPLICATE]: DUPLICATE_MESSAGE, [TAG_ERROR_CODE.DUPLICATE]: DUPLICATE_MESSAGE }
const NAME_MAX_LENGTH = { category: CATEGORY_NAME_MAX_LENGTH, tag: TAG_NAME_MAX_LENGTH } as const

/** The hub answers a new name that is taken with the row that has it, so a number that the page already shows counts as taken. */
export const TaxonomyNameDialog: FC<TaxonomyNameDialogProps> = ({ kind, row, rows, open, onOpenChange }) => {
    const [error, setError] = useState<string>()

    const { mutateAsync: createCategory } = useTaxonomyMutation({ action: createCategoryAction })
    const { mutateAsync: createTag } = useTaxonomyMutation({ action: createTagAction })
    const { mutateAsync: renameCategory } = useTaxonomyMutation({
        action: ({ id, name }: { id: number; name: string }) => renameCategoryAction(id, name),
        successMessage: '카테고리의 이름을 바꿨습니다.',
    })
    const { mutateAsync: renameTag } = useTaxonomyMutation({
        action: ({ id, name }: { id: number; name: string }) => renameTagAction(id, name),
        successMessage: '태그의 이름을 바꿨습니다.',
    })

    const kindLabel = TAXONOMY_KIND_LABEL[kind]
    const actionLabel = row ? '이름 바꾸기' : '추가'
    const maxLength = NAME_MAX_LENGTH[kind]

    const create = async (name: string) => {
        const id = kind === 'category' ? (await createCategory(name)).categoryId : (await createTag(name)).tagId
        if (rows.some((existing) => existing.kind === kind && existing.id === id)) {
            setError(DUPLICATE_MESSAGE)
            return false
        }

        toast.success(`${kindLabel}를 추가했습니다.`)
        return true
    }

    const rename = async (id: number, name: string) => {
        await (kind === 'category' ? renameCategory({ id, name }) : renameTag({ id, name }))
        return true
    }

    const handleSubmit = async (name: string) => {
        if (name === row?.name) return true
        if (name.length > maxLength) {
            setError(`${maxLength}자까지 쓸 수 있습니다.`)
            return false
        }

        try {
            return await (row ? rename(row.id, name) : create(name))
        } catch (cause) {
            setError(getConsoleErrorMessage(cause, row ? '이름을 바꾸지 못했습니다.' : '추가하지 못했습니다.', DUPLICATE_MESSAGE_BY_CODE))
            return false
        }
    }

    return (
        <NameDialog
            open={open}
            title={`${kindLabel} ${actionLabel}`}
            label='이름'
            initialName={row?.name}
            shouldSelectText={row !== undefined}
            error={error}
            submitLabel={actionLabel}
            cancelLabel='취소'
            onSubmit={handleSubmit}
            onNameChange={() => setError(undefined)}
            onOpenChange={onOpenChange}
        />
    )
}
