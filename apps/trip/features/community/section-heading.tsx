import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CellButton } from '@/shared/ui/cell-button'
import { SectionBar } from '@/shared/ui/section-bar'

export type SectionHeadingProps<T extends string> = {
    title: string
    description?: string
    moreHref?: T
    moreLabel?: string
}

export const SectionHeading = <T extends string>({ title, description, moreHref, moreLabel }: SectionHeadingProps<T>) => {
    const t = useTranslations('community.pagination')

    return (
        <SectionBar title={title} description={description}>
            {moreHref !== undefined && (
                <CellButton className='min-h-9 text-muted-foreground' asChild>
                    <Link href={moreHref}>{moreLabel ?? t('more')}</Link>
                </CellButton>
            )}
        </SectionBar>
    )
}
