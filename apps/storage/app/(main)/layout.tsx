import type { FC, PropsWithChildren } from 'react'
import { AuthProvider } from '@shared/provider/auth-provider'
import { AppHeader } from '@widgets/header/app-header'

const MainLayout: FC<PropsWithChildren> = ({ children }) => {
    return (
        <AuthProvider>
            <div className='flex min-h-dvh flex-col bg-background text-foreground'>
                <AppHeader />
                <main className='flex min-w-0 flex-1 flex-col'>{children}</main>
            </div>
        </AuthProvider>
    )
}

export default MainLayout
