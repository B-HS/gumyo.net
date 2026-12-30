import { TriangleAlert } from 'lucide-react'
import type { FC } from 'react'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton, type BusyButtonProps } from '@shared/ui/busy-button'

type AuthSubmitProps = {
    /** Id of the alert, for the inputs that the error belongs to. */
    errorId?: string
    errorTitle?: string
    /** The server error. It is hidden while `isPending`, so the same message is announced again when it returns. */
    errorMessage: string | null
    label: string
    pendingLabel: string
    isPending: boolean
    /** Whether another way to sign in is in progress. */
    isLocked?: boolean
    variant?: BusyButtonProps['variant']
}

/** The end of a sign-in or sign-up form: why the server refused, then the submit button. */
export const AuthSubmit: FC<AuthSubmitProps> = ({ errorId, errorTitle, errorMessage, label, pendingLabel, isPending, isLocked = false, variant }) => (
    <>
        {errorMessage === null || isPending ? null : (
            <ActionAlert
                id={errorId}
                variant='destructive'
                icon={<TriangleAlert />}
                title={errorTitle}
                description={errorMessage}
                className='px-4 py-3.5'
            />
        )}
        <BusyButton type='submit' size='lg' variant={variant} isBusy={isPending} busyLabel={pendingLabel} disabled={isLocked && !isPending}>
            {label}
        </BusyButton>
    </>
)
