import type { FC, Ref } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { listRoleChoices, toggleRole } from '@widgets/gumyo/user-detail/user-settings-form.schema'

type UserRoleChoicesProps = {
    savedRoles: readonly string[]
    value: readonly string[]
    labelId: string
    errorId?: string
    disabled?: boolean
    ref?: Ref<HTMLDivElement>
    onChange: (roles: string[]) => void
}

const ROLE_TEXT = new Map([
    ['admin', { label: '관리자', description: '모든 관리 화면' }],
    ['editor', { label: '편집자', description: '블로그와 메시지' }],
    ['operator', { label: '운영자', description: '로그와 날씨' }],
    ['user', { label: '사용자', description: '내 화면' }],
])

export const UserRoleChoices: FC<UserRoleChoicesProps> = ({ savedRoles, value, labelId, errorId, disabled, ref, onChange }) => (
    <div ref={ref} role='group' aria-labelledby={labelId} aria-describedby={errorId} className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
        {listRoleChoices(savedRoles).map((role) => {
            const text = ROLE_TEXT.get(role)

            return (
                <label
                    key={role}
                    className='flex h-9 min-w-0 items-center gap-2 border border-border px-2.5 text-xs transition-colors hover:bg-muted/60 has-disabled:pointer-events-none has-disabled:opacity-40 has-data-[state=checked]:bg-muted/60'>
                    <Checkbox
                        checked={value.includes(role)}
                        disabled={disabled}
                        aria-invalid={errorId ? true : undefined}
                        onCheckedChange={(checked) => onChange(toggleRole(value, role, checked === true))}
                    />
                    <span className='shrink-0 font-medium text-foreground'>{text?.label ?? role}</span>
                    <span className='min-w-0 truncate text-2xs leading-normal text-muted-foreground'>{text?.description}</span>
                </label>
            )
        })}
    </div>
)
