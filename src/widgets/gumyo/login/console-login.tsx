import 'server-only'
import { redirect } from 'next/navigation'
import type { FC } from 'react'
import { getHubSession } from '@entities/auth/session.server'
import { CONSOLE_SECTIONS, type ConsoleSection, POLICY_PATH } from '@shared/gumyo/constants/site'
import { hasPermission } from '@shared/gumyo/lib/console-permission'
import { NEXT_PATH_PARAM, resolveNextPath } from '@shared/lib/login-path'
import { readFirstParam } from '@shared/lib/search-params'
import { SiteMain } from '@shared/ui/site-main'
import { getLoginErrorMessage } from '@widgets/gumyo/login/login-error.constant'
import { LOGIN_LABELS, NO_PERMISSION_HINT, SECTION_LOGIN_LABELS } from '@widgets/gumyo/login/login-label.constant'
import { POLICY_BAR_TITLE } from '@widgets/gumyo/policy/policy.constant'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { SocialLoginPanel } from '@widgets/login/social-login-panel'

type ConsoleLoginProps = { section: ConsoleSection; searchParams: Promise<Record<string, string | string[] | undefined>> }

const LOGIN_PROVIDERS = ['google', 'github'] as const
const LOGIN_PATHS = Object.values(CONSOLE_SECTIONS).map(({ loginPath }) => loginPath)

export const ConsoleLogin: FC<ConsoleLoginProps> = async ({ section, searchParams }) => {
    const [query, session] = await Promise.all([searchParams, getHubSession()])
    const { rootPath } = CONSOLE_SECTIONS[section]
    const nextPath = resolveNextPath(query[NEXT_PATH_PARAM], { fallback: rootPath, loginPaths: LOGIN_PATHS, rootPath })
    const errorCode = readFirstParam(query.error)
    const isAllowed = session !== null && (section === 'manage' || hasPermission(session.permissions, 'dashboard:read'))
    if (isAllowed && !errorCode) redirect(nextPath)

    const { home, featureTitle, features, ...sectionLabels } = SECTION_LOGIN_LABELS[section]
    const signedInBack = isAllowed
        ? { path: nextPath, label: home, hint: LOGIN_LABELS.signedInHint }
        : { path: CONSOLE_SECTIONS.manage.rootPath, label: SECTION_LOGIN_LABELS.manage.home, hint: NO_PERMISSION_HINT }
    const back = session ? signedInBack : { path: POLICY_PATH, label: POLICY_BAR_TITLE, hint: undefined }

    return (
        <div className='flex min-h-dvh flex-col'>
            <SiteMain>
                <SocialLoginPanel
                    user={session ? { name: session.user.email } : null}
                    nextPath={nextPath}
                    backPath={back.path}
                    providers={LOGIN_PROVIDERS}
                    errorMessage={errorCode ? getLoginErrorMessage(errorCode) : null}
                    failedProvider={LOGIN_PROVIDERS.find((provider) => provider === query[LOGIN_PROVIDER_PARAM])}
                    labels={{ ...LOGIN_LABELS, ...sectionLabels, back: back.label, signedInHint: back.hint }}
                    featureTitle={featureTitle}
                    features={features}
                />
            </SiteMain>
        </div>
    )
}
