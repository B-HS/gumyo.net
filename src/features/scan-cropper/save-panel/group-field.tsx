import type { FC, PropsWithChildren } from 'react'
import { Field, FieldLabel } from '@sharpening/core/components/field'

export type GroupFieldProps = PropsWithChildren<{ label: string; labelId: string }>

export const GroupField: FC<GroupFieldProps> = ({ label, labelId, children }) => (
    <Field role='presentation' className='min-w-0'>
        <FieldLabel asChild className='-my-0.5 min-w-0 leading-4'>
            <span id={labelId}>{label}</span>
        </FieldLabel>
        {children}
    </Field>
)
