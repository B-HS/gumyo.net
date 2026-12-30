import { useId, type FC } from 'react'
import { formatOrdinal } from '@shared/lib/format-ordinal'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'

export type LoginFeature = { title: string; description: string }
export type LoginFeatureListProps = { title: string; features: readonly LoginFeature[] }

export const LoginFeatureList: FC<LoginFeatureListProps> = ({ title, features }) => {
    const titleId = useId()

    return (
        <section data-slot='login-feature-list' aria-labelledby={titleId} className='flex min-w-0 flex-1 flex-col bg-card'>
            <SectionBar title={title} titleId={titleId} />
            <RowList labelledBy={titleId} hasClosingLine={false}>
                {features.map((feature, index) => (
                    <li key={feature.title} className='flex min-h-14 min-w-0 items-center gap-2.5 border-b border-border px-3.5 py-2'>
                        <span aria-hidden='true' className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>
                            {formatOrdinal(index + 1)}
                        </span>
                        <div className='flex min-w-0 flex-col gap-0.5'>
                            <p className='text-xs leading-normal font-medium'>{feature.title}</p>
                            <p title={feature.description} className='truncate text-2xs leading-normal text-muted-foreground'>
                                {feature.description}
                            </p>
                        </div>
                    </li>
                ))}
            </RowList>
        </section>
    )
}
