import type { FC } from 'react'
import { MailLogin } from '@widgets/mail/login/mail-login.client'

const LoginPage: FC<PageProps<'/sites/mail/[locale]/login'>> = async ({ searchParams }) => {
    const { error } = await searchParams

    return <MailLogin hasReturnError={error !== undefined} />
}

export default LoginPage
