import { notFound, redirect } from 'next/navigation'
import { cache, type FC } from 'react'
import { getOpenForm } from '@entities/memo/form/open-form.server'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createLoginHref } from '@shared/lib/login-path'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { LOGIN_PATH } from '@shared/memo/constants/site'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import { getMemoLocale } from '@shared/memo/i18n/get-memo-locale'
import { createFormHref } from '@shared/memo/lib/public-address'
import { ClosedForm, PublicForm } from '@widgets/memo/public-form/public-form.client'

type FormPageProps = { params: Promise<{ id: string }> }

const CLOSED = 'closed'

/** Some forms are only for those who are signed in, and a form can be closed. */
const readForm = cache(async (id: string) => {
    try {
        return await getOpenForm(id)
    } catch (error) {
        if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED) redirect(createLoginHref(createFormHref(id), { loginPath: LOGIN_PATH }))
        if (isApiError(error) && error.status === HTTP_STATUS.CONFLICT) return CLOSED
        throw error
    }
})

export const generateMetadata = async ({ params }: FormPageProps) => {
    const [form, locale] = await Promise.all([params.then(({ id }) => readForm(id)), getMemoLocale()])
    const { memo } = MEMO_CATALOGS[locale]
    if (form === null) return { title: memo.lostTitle, robots: NO_INDEX_ROBOTS }
    return {
        title: form === CLOSED ? memo.form.closedTitle : form.title || memo.database.viewType.form,
        description: form === CLOSED ? undefined : form.description || undefined,
        robots: NO_INDEX_ROBOTS,
    }
}

const FormPage: FC<FormPageProps> = async ({ params }) => {
    const form = await readForm((await params).id)
    if (form === null) return notFound()
    return form === CLOSED ? <ClosedForm /> : <PublicForm form={form} />
}

export default FormPage
