import type { FC, PropsWithChildren, ReactNode } from 'react'
import { FactList, type FactListItem } from '@shared/ui/fact-list'
import { Section } from '@shared/ui/section'

export type RecordColumnsProps = PropsWithChildren<{
    properties: readonly FactListItem[]
    propertiesTitle?: string
    actions?: ReactNode
}>

/**
 * Wide column and, from 1024px, a 320px column with the properties. `actions` takes `RecordActions` and is drawn below the properties.
 */
export const RecordColumns: FC<RecordColumnsProps> = ({ properties, propertiesTitle = '속성', actions, children }) => (
    <div data-slot='record-columns' className='flex min-w-0 grow flex-col lg:flex-row'>
        <div className='flex min-w-0 flex-col *:last:border-b! lg:flex-1'>{children}</div>
        <aside aria-label={propertiesTitle} className='flex min-w-0 flex-col *:last:border-b! lg:w-80 lg:shrink-0 lg:border-s lg:border-border'>
            <Section title={propertiesTitle} variant='rail' className='bg-sidebar'>
                <FactList variant='rail' items={properties} />
            </Section>
            {actions}
        </aside>
    </div>
)
