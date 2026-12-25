import { getLocale } from 'next-intl/server'
import { getHubSession } from '@entities/auth/session.server'
import { redirect } from '@shared/mail/i18n/navigation'
import { MailScreen } from '@widgets/mail/mail-screen/mail-screen.client'

const LOGIN_PATH = '/login'

const MailPage = async () => {
    const session = await getHubSession()
    if (session === null) return redirect({ href: LOGIN_PATH, locale: await getLocale() })

    return <MailScreen />
}

export default MailPage
