import { joinIds } from '@shared/ui/join-ids'

type FormControlState = {
    /** `htmlFor` of the `FormField` around the control. */
    id: string
    error?: unknown
    /** Whether the field shows a hint. */
    hasHint?: boolean
}

/** Ties a control to the label, the hint and the error of the `FormField` around it. */
export const getFormControlProps = ({ id, error, hasHint = false }: FormControlState) => ({
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': joinIds(hasHint && `${id}-hint`, Boolean(error) && `${id}-error`),
})
