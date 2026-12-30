import { LogOut } from 'lucide-react'
import type { FC } from 'react'
import { BusyButton } from '@shared/ui/busy-button'
import { Section } from '@shared/ui/section'
import { UserIdentity } from '@shared/ui/user-identity'

type ConnectIdentitySectionProps = {
    title: string
    name: string
    email: string
    signOutLabel: string
    isSigningOut: boolean
    isLocked: boolean
    onSignOut: () => void
}

/** Says which user of the hub is signed in, with a button to sign out. */
export const ConnectIdentitySection: FC<ConnectIdentitySectionProps> = ({ title, name, email, signOutLabel, isSigningOut, isLocked, onSignOut }) => (
    <Section title={title}>
        <div className='flex flex-wrap items-center justify-between gap-3 p-3.5'>
            <UserIdentity name={name} avatarUrl={null} description={email} />
            <BusyButton
                type='button'
                variant='outline'
                isBusy={isSigningOut}
                busyLabel={signOutLabel}
                icon={<LogOut aria-hidden='true' />}
                disabled={isLocked}
                onClick={onSignOut}>
                {signOutLabel}
            </BusyButton>
        </div>
    </Section>
)
