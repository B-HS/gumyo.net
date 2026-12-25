import type { Metadata } from 'next'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { ResumeCreate } from '@widgets/gumyo/resume-editor/resume-create.client'

export const metadata: Metadata = { title: '새 이력서' }

const NewResumePage = withConsoleAccess({ section: 'manage', path: '/manage/resume/new' }, ({ can }) => (
    <ResumeCreate listHref='/manage/resume' isSiteOwner={can('resume:write')} />
))

export default NewResumePage
