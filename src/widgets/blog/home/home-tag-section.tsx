import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { TagItem } from '@entities/tag/tag.schema'
import { TagList } from '@features/blog/tag-list/tag-list'
import { SectionBar } from '@shared/ui/section-bar'
import { HOME_SECTION_CLASS } from '@widgets/blog/home/home-layout.constant'

const TITLE_ID = 'home-tag-title'

type HomeTagSectionProps = {
    tags: readonly TagItem[]
    className?: string
}

export const HomeTagSection: FC<HomeTagSectionProps> = ({ tags, className }) => (
    <section data-slot='home-tags' aria-labelledby={TITLE_ID} className={cn(HOME_SECTION_CLASS, className)}>
        <SectionBar eyebrow='TAGS' title='자주 쓴 태그' titleId={TITLE_ID} count={tags.length} />
        <TagList tags={tags} className='content-start p-3.5' />
    </section>
)
