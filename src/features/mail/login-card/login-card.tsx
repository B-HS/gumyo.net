import { useId, type FC } from 'react'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'

export type LoginCardProps = {
    title: string
    description: string
    buttonLabel: string
    pendingLabel: string
    isPending: boolean
    onLogin: () => void
}

const PROVIDER = 'github'
const PROVIDERS = [PROVIDER] as const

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
                <SocialSignInButtons
                    providers={PROVIDERS}
                    pendingProvider={isPending ? PROVIDER : null}
                    labels={{ providers: { [PROVIDER]: buttonLabel }, pending: pendingLabel }}
                    emphasis='default'
                    layout='stack'
                    onSignIn={onLogin}
                />
            </div>
        </section>
    )
}
