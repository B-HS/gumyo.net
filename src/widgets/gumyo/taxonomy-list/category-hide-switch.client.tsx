'use client'

import { type FC, useOptimistic, useTransition } from 'react'
import { Switch } from '@sharpening/core/components/switch'
import { setCategoryHiddenAction } from '@entities/category/category.action'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import type { CategoryRow } from '@widgets/gumyo/taxonomy-list/taxonomy-row'
import { useTaxonomyMutation } from '@widgets/gumyo/taxonomy-list/use-taxonomy-mutation'

type CategoryHideSwitchProps = { category: CategoryRow }

/** Sends the wanted value, not a flip. It shows that value and locks its own row until the page has the answer. */
export const CategoryHideSwitch: FC<CategoryHideSwitchProps> = ({ category: { id, name, isHide } }) => {
    const [shownIsHide, setShownIsHide] = useOptimistic(isHide)
    const [isPending, startTransition] = useTransition()

    const { mutateAsync } = useTaxonomyMutation({
        action: (nextIsHide: boolean) => setCategoryHiddenAction(id, nextIsHide),
        successMessage: (category) => (category.isHide ? '카테고리를 숨겼습니다. 글은 계속 공개됩니다.' : '카테고리의 숨김을 풀었습니다.'),
        toErrorMessage: (error) => getConsoleErrorMessage(error, '숨김을 바꾸지 못했습니다.'),
    })

    const handleChange = (nextIsHide: boolean) => {
        if (isPending) return

        startTransition(async () => {
            setShownIsHide(nextIsHide)
            await mutateAsync(nextIsHide).catch(() => undefined)
        })
    }

    return (
        <Switch
            aria-label={`${name} 숨김`}
            aria-busy={isPending || undefined}
            aria-disabled={isPending || undefined}
            checked={shownIsHide}
            onCheckedChange={handleChange}
            className='align-middle aria-disabled:cursor-progress aria-disabled:opacity-40'
        />
    )
}
