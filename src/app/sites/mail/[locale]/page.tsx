import { getLocale } from 'next-intl/server'
import { redirect } from '@shared/mail/i18n/navigation'

const HomePage = async () => redirect({ href: '/mail', locale: await getLocale() })

export default HomePage
