'use client'

import { type FC, useId, useState } from 'react'
import { toast } from 'sonner'
import { deleteCategoryAction } from '@entities/category/category.action'
import { CATEGORY_ERROR_CODE } from '@entities/category/category.schema'
import { isApiError } from '@shared/api/api-error'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FormField } from '@shared/ui/form-field'
import { formatCount } from '@shared/ui/format-count'
import { OptionSelect } from '@shared/ui/option-select'
import type { CategoryRow } from '@widgets/gumyo/taxonomy-list/taxonomy-row'
import { useTaxonomyMutation } from '@widgets/gumyo/taxonomy-list/use-taxonomy-mutation'

type CategoryDeleteDialogProps = {
    category: CategoryRow
    /** Every category of the page, whatever its conditions. */
    categories: readonly CategoryRow[]
    open: boolean
    onOpenChange: (open: boolean) => void
    onCloseAutoFocus: (event: Event) => void
}

const MISSING_MESSAGE = '이미 없는 카테고리입니다. 목록을 다시 확인하세요.'
const DELETE_ERROR_MESSAGE = { [CATEGORY_ERROR_CODE.NOT_FOUND]: MISSING_MESSAGE }

/**
 * Asks before a category is deleted, and where its posts go when it has any.
 * The count leaves out the drafts of published posts, so the hub may still refuse, and then the same dialog asks for the other category.
 */
export const CategoryDeleteDialog: FC<CategoryDeleteDialogProps> = ({ category, categories, open, onOpenChange, onCloseAutoFocus }) => {
    const [isRefused, setIsRefused] = useState(false)
    const [moveTo, setMoveTo] = useState('')
    const [error, setError] = useState<string>()
    const selectId = useId()

    const { mutateAsync: remove } = useTaxonomyMutation({
        action: (target: number | undefined) => deleteCategoryAction(category.id, target),
    })

    const hasPosts = category.totalPostCount > 0
    const needsTarget = hasPosts || isRefused
    const options = categories
        .filter(({ id }) => id !== category.id)
        .map(({ id, name, isHide }) => ({ value: id.toString(), label: isHide ? `${name} (숨김)` : name }))
    const target = categories.find(({ id }) => id !== category.id && id.toString() === moveTo)

    const getDescription = () => {
        if (isRefused) return '작업 중인 글이 이 카테고리를 쓰고 있습니다. 옮길 카테고리를 고르세요.'
        if (hasPosts) return `글 ${formatCount(category.totalPostCount)}개를 옮길 카테고리를 고르세요. 지운 카테고리는 되돌릴 수 없습니다.`
        return '이 카테고리를 쓰는 글이 없습니다. 되돌릴 수 없습니다.'
    }

    const handleMoveToChange = (nextMoveTo: string) => {
        setMoveTo(nextMoveTo)
        setError(undefined)
    }

    const handleConfirm = async () => {
        if (needsTarget && !target) {
            setError(options.length === 0 ? '옮길 카테고리가 없습니다. 카테고리를 먼저 추가하세요.' : '옮길 카테고리를 고르세요.')
            return false
        }

        try {
            await remove(needsTarget ? target?.id : undefined)
            toast.success(needsTarget ? '글을 옮기고 카테고리를 삭제했습니다.' : '카테고리를 삭제했습니다.')
            return true
        } catch (cause) {
            if (isApiError(cause) && cause.code === CATEGORY_ERROR_CODE.HAS_POSTS) {
                setIsRefused(true)
                return false
            }
            toast.error(getConsoleErrorMessage(cause, '카테고리를 삭제하지 못했습니다.', DELETE_ERROR_MESSAGE))
            return isMissing(cause)
        }
    }

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            title={`'${category.name}' 카테고리를 삭제할까요?`}
            description={<span role={isRefused ? 'alert' : undefined}>{getDescription()}</span>}
            cancelLabel='취소'
            confirmLabel={needsTarget ? '옮기고 삭제' : '삭제'}
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}>
            {needsTarget ? (
                <FormField label='옮길 카테고리' htmlFor={selectId} error={error}>
                    <OptionSelect
                        id={selectId}
                        options={options}
                        value={target ? moveTo : ''}
                        placeholder='카테고리 고르기'
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${selectId}-error` : undefined}
                        onValueChange={handleMoveToChange}
                    />
                </FormField>
            ) : null}
        </ConfirmDialog>
    )
}
