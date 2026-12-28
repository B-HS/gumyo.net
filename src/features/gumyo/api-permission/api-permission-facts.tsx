import type { FC } from 'react'
import { getActionLabel, getReachLabel, getResourceLabel, parseApiPermission } from '@features/gumyo/api-permission/api-permission-label'
import { FactList } from '@shared/ui/fact-list'
import { SectionBar } from '@shared/ui/section-bar'

export type ApiPermissionFactsProps = { permissions: readonly string[] }

const REACHES = ['own', 'all'] as const

/** Every permission of a token, one line for each resource. */
export const ApiPermissionFacts: FC<ApiPermissionFactsProps> = ({ permissions }) => {
    const parsed = permissions.map(parseApiPermission)

    return REACHES.map((reach) => {
        const ofReach = parsed.filter((permission) => permission.reach === reach)
        if (ofReach.length === 0) return null

        const resources = [...new Set(ofReach.map(({ resource }) => resource))]
        return (
            <section key={reach} aria-label={`${getReachLabel(reach)} 권한`} className='shrink-0'>
                <SectionBar title={`${getReachLabel(reach)} 권한`} headingTag='h3' count={ofReach.length} />
                <FactList
                    className='border-b border-border'
                    items={resources.map((resource) => ({
                        id: resource,
                        label: getResourceLabel(resource),
                        value: ofReach
                            .filter((permission) => permission.resource === resource)
                            .map(({ action }) => getActionLabel(action))
                            .join(', '),
                    }))}
                />
            </section>
        )
    })
}
