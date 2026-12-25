import type { FC, Ref } from 'react'
import { Input } from '@sharpening/core/components/input'
import { InputGroup } from '@sharpening/core/components/input-group'
import { QUOTA_UNITS, type QuotaValue, readQuota } from '@features/gumyo/quota-input/quota-value'
import { formatFileSize } from '@shared/lib/format-file-size'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import { OptionSelect } from '@shared/ui/option-select'

export type QuotaInputProps = {
    id: string
    value: QuotaValue
    usedBytes: number
    error?: string
    disabled?: boolean
    ref?: Ref<HTMLInputElement>
    onChange: (value: QuotaValue) => void
}

const UNIT_OPTIONS = QUOTA_UNITS.map((unit) => ({ value: unit, label: unit }))

/** Storage quota as a number and its unit. A quota below what is already used gets a warning but stays allowed. */
export const QuotaInput: FC<QuotaInputProps> = ({ id, value, usedBytes, error, disabled, ref, onChange }) => {
    const { bytes } = readQuota(value)
    const isBelowUsage = bytes !== null && bytes < usedBytes

    return (
        <FormField
            label='저장 한도'
            htmlFor={id}
            error={error}
            hint={
                <>
                    <span className='tabular-nums'>{formatFileSize(usedBytes)} 사용 중</span>
                    <span role='status' className='text-warning'>
                        {isBelowUsage ? ' · 이미 쓴 양보다 작아 새 파일을 올릴 수 없습니다.' : null}
                    </span>
                </>
            }>
            <InputGroup>
                <Input
                    ref={ref}
                    id={id}
                    inputMode='decimal'
                    autoComplete='off'
                    value={value.amount}
                    disabled={disabled}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={joinIds(`${id}-hint`, Boolean(error) && `${id}-error`)}
                    onChange={(event) => onChange({ ...value, amount: event.target.value })}
                    className='min-w-0 flex-1 font-mono tabular-nums'
                />
                <OptionSelect
                    aria-label='저장 한도 단위'
                    options={UNIT_OPTIONS}
                    value={value.unit}
                    disabled={disabled}
                    onValueChange={(unit) => onChange({ ...value, unit })}
                    className='h-full w-20 shrink-0 border-s border-border [&>select]:h-full [&>select]:border-0'
                />
            </InputGroup>
        </FormField>
    )
}
