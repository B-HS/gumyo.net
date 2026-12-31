import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { describeApiPermission, getActionLabel, getReachLabel, getResourceLabel } from '@features/gumyo/api-permission/api-permission-label'

type PermissionChoice = { name: string; reach: 'own' | 'all'; resource: string; action: string }

export type ApiPermissionPickerProps = {
    /** Every permission that can be chosen, in the order in which they are shown. */
    choices: readonly PermissionChoice[]
    value: readonly string[]
    disabled?: boolean
    onChange: (value: string[]) => void
}

const REACHES = [
    { reach: 'own', description: '이 계정의 자료만 다룹니다.' },
    { reach: 'all', description: '모두의 자료를 다룹니다. 내 역할이 바뀌면 바로 막힙니다.' },
] as const
const ACTIONS = ['read', 'write', 'send', 'delete'] as const
const HEAD_CLASS_NAME = 'h-8 border-b border-border text-2xs font-normal text-muted-foreground'

/** Table with a line for each resource and a checkbox for each thing that a program may do with it. What few resources have gets a line of its own. */
export const ApiPermissionPicker: FC<ApiPermissionPickerProps> = ({ choices, value, disabled = false, onChange }) => {
    const chosen = new Set(value)

    const changeChosen = (names: readonly string[], isChosen: boolean) => {
        const changed = new Set(names)
        onChange(choices.map(({ name }) => name).filter((name) => (changed.has(name) ? isChosen : chosen.has(name))))
    }

    const renderCheckbox = ({ name }: PermissionChoice) => (
        <Checkbox
            aria-label={describeApiPermission(name)}
            checked={chosen.has(name)}
            disabled={disabled}
            onCheckedChange={(checked) => changeChosen([name], checked === true)}
            className='align-middle after:absolute after:inset-0'
        />
    )

    return (
        <div className='flex flex-col gap-3'>
            {REACHES.map(({ reach, description }) => {
                const ofReach = choices.filter((choice) => choice.reach === reach)
                if (ofReach.length === 0) return null

                const label = getReachLabel(reach)
                const actions = ACTIONS.filter((action) => ofReach.some((choice) => choice.action === action))
                const rare = ofReach.filter((choice) => ACTIONS.every((action) => action !== choice.action))
                const resources = [...new Set(ofReach.filter((choice) => !rare.includes(choice)).map(({ resource }) => resource))]
                const readNames = ofReach.filter(({ action }) => action === 'read').map(({ name }) => name)
                const isEveryReadChosen = readNames.every((name) => chosen.has(name))

                return (
                    <div key={reach} className='border border-border'>
                        <div className='flex items-stretch justify-between border-b border-border bg-muted/40'>
                            <div className='flex min-w-0 flex-col gap-1 px-2.5 py-2'>
                                <p className='text-xs leading-none font-medium'>{label}</p>
                                <p className='text-2xs leading-4 text-muted-foreground'>{description}</p>
                            </div>
                            {readNames.length > 0 ? (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='bar-sm'
                                    disabled={disabled}
                                    aria-pressed={isEveryReadChosen}
                                    aria-label={`${label} 읽기 모두 고르기`}
                                    onClick={() => changeChosen(readNames, !isEveryReadChosen)}
                                    className='h-auto shrink-0 border-s border-border px-3 text-2xs'>
                                    {isEveryReadChosen ? '읽기 모두 빼기' : '읽기 모두'}
                                </Button>
                            ) : null}
                        </div>
                        <table aria-label={`${label} 권한`} className='w-full table-fixed text-xs'>
                            <thead>
                                <tr>
                                    <th scope='col' className={`${HEAD_CLASS_NAME} ps-2.5 text-start`}>
                                        자료
                                    </th>
                                    {actions.map((action) => (
                                        <th key={action} scope='col' className={`${HEAD_CLASS_NAME} w-14 text-center`}>
                                            {getActionLabel(action)}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {resources.map((resource) => (
                                    <tr key={resource} className='border-b border-border last:border-b-0 hover:bg-muted/40'>
                                        <th scope='row' className='h-9 truncate ps-2.5 text-start font-normal'>
                                            {getResourceLabel(resource)}
                                        </th>
                                        {actions.map((action) => {
                                            const choice = ofReach.find((item) => item.resource === resource && item.action === action)

                                            return (
                                                <td key={action} className='relative h-9 text-center align-middle'>
                                                    {choice ? renderCheckbox(choice) : null}
                                                </td>
                                            )
                                        })}
                                    </tr>
                                ))}
                                {rare.map((choice) => (
                                    <tr key={choice.name} className='border-b border-border last:border-b-0 hover:bg-muted/40'>
                                        <th scope='row' colSpan={Math.max(actions.length, 1)} className='h-9 truncate ps-2.5 text-start font-normal'>
                                            {`${getResourceLabel(choice.resource)} ${getActionLabel(choice.action)}`}
                                        </th>
                                        <td className='relative h-9 w-14 text-center align-middle'>{renderCheckbox(choice)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            })}
        </div>
    )
}
