import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CategoryItem } from '@entities/category/category.schema'
import { createCategoryListPath } from '@shared/blog/constants/article-path'
import { CountText } from '@shared/ui/count-text'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { HOME_SECTION_CLASS } from '@widgets/blog/home/home-layout.constant'

const TITLE_ID = 'home-topic-title'

type HomeTopicSectionProps = {
    categories: readonly CategoryItem[]
    className?: string
}

export const HomeTopicSection: FC<HomeTopicSectionProps> = ({ categories, className }) => (
    <section data-slot='home-topics' aria-labelledby={TITLE_ID} className={cn(HOME_SECTION_CLASS, className)}>
        <SectionBar eyebrow='TOPICS' title='주제' titleId={TITLE_ID} count={categories.length} />
        <RowList labelledBy={TITLE_ID} hasClosingLine={false}>
            {categories.map((category) => (
                <ListRow
                    key={category.categoryId}
                    href={createCategoryListPath(category.categoryId)}
                    prefetch={false}
                    title={category.category}
                    trailing={<CountText value={category.postCount} unit='편' />}
                />
            ))}
        </RowList>
    </section>
)
