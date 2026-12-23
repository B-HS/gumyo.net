import type { FC, PropsWithChildren } from 'react'
import { AuthSidebar } from '@/features/auth/auth-sidebar'

const AuthLayout: FC<PropsWithChildren> = ({ children }) => {
    return (
        <div className='grid min-h-dvh grid-cols-1 bg-background text-foreground lg:grid-cols-2'>
            <AuthSidebar />
            <main className='grid place-items-center p-4'>{children}</main>
        </div>
    )
}

export default AuthLayout
