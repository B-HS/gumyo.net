import type { Metadata } from 'next'
import type { FC } from 'react'
import { readFirstParam } from '@shared/lib/search-params'
import { Login } from '@widgets/rirekisyo/login/login.client'

export const metadata: Metadata = { title: 'ログイン' }

const LoginPage: FC<PageProps<'/sites/rirekisyo/login'>> = async ({ searchParams }) => {
    const errorCode = readFirstParam((await searchParams).error)

    return (
        <main className='flex min-h-dvh items-center justify-center bg-muted p-4'>
            <Login returnErrorCode={errorCode ?? null} />
        </main>
    )
}

export default LoginPage
