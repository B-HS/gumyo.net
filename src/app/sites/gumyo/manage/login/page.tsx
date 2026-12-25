import type { Metadata } from 'next'
import type { ComponentProps, FC } from 'react'
import { ConsoleLogin } from '@widgets/gumyo/login/console-login'
import { SECTION_LOGIN_LABELS } from '@widgets/gumyo/login/login-label.constant'

export const metadata: Metadata = { title: SECTION_LOGIN_LABELS.manage.title }

const ManageLoginPage: FC<Pick<ComponentProps<typeof ConsoleLogin>, 'searchParams'>> = ({ searchParams }) => (
    <ConsoleLogin section='manage' searchParams={searchParams} />
)

export default ManageLoginPage
