import { Lock } from 'lucide-react'
import type { FC } from 'react'
import { CheckboxField, type CheckboxFieldProps } from '@shared/ui/checkbox-field'

export type CommentSecretFieldProps = Pick<CheckboxFieldProps, 'checked' | 'onCheckedChange' | 'disabled'>

export const CommentSecretField: FC<CommentSecretFieldProps> = (props) => (
    <CheckboxField
        label={
            <>
                <Lock aria-hidden='true' />
                비밀 댓글
            </>
        }
        {...props}
    />
)
