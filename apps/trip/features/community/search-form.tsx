import { useTranslations } from 'next-intl'
import { SEARCH_QUERY_MAX_LENGTH, SEARCH_QUERY_PARAM } from '@/shared/constant/community'
import { CellButton } from '@/shared/ui/cell-button'
import { Input } from '@sharpening/core/components/input'

export type SearchFormProps<T extends string> = {
    action: T
    defaultQuery: string
    placeholder?: string
}

export const SearchForm = <T extends string>({ action, defaultQuery, placeholder }: SearchFormProps<T>) => {
    const t = useTranslations('community.search')

    return (
        <form className='flex gap-px bg-seam' method='get' action={action}>
            <Input
                className='h-10 min-w-0 flex-1 border-0 bg-card px-3 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'
                name={SEARCH_QUERY_PARAM}
                type='search'
                defaultValue={defaultQuery}
                placeholder={placeholder ?? t('placeholder')}
                maxLength={SEARCH_QUERY_MAX_LENGTH}
                aria-label={t('label')}
            />
            <CellButton type='submit'>{t('submit')}</CellButton>
        </form>
    )
}
