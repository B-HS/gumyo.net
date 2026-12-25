import { useId, type FC } from 'react'
import { BusyButton } from '@shared/ui/busy-button'
import { GithubIcon } from '@shared/ui/github-icon'

export type LoginCardProps = {
    title: string
    description: string
    buttonLabel: string
    pendingLabel: string
    isPending: boolean
    onLogin: () => void
}

export const LoginCard: FC<LoginCardProps> = ({ title, description, buttonLabel, pendingLabel, isPending, onLogin }) => {
    const headingId = useId()

    return (
        <section aria-labelledby={headingId} className='w-full max-w-sm border border-border bg-card'>
            <div className='flex h-10 items-center border-b border-border px-4'>
                <h1 id={headingId} className='text-sm font-semibold'>
                    {title}
                </h1>
            </div>
            <div className='flex flex-col gap-3 p-4'>
                <p className='text-xs text-muted-foreground'>{description}</p>
                <BusyButton
                    type='button'
                    size='lg'
                    className='w-full'
                    isBusy={isPending}
                    busyLabel={pendingLabel}
                    icon={<GithubIcon aria-hidden='true' />}
                    onClick={onLogin}>
                    {buttonLabel}
                </BusyButton>
            </div>
        </section>
    )
}
