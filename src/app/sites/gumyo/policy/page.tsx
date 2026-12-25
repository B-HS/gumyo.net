import { POLICY_PATH } from '@shared/gumyo/constants/site'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { Policy } from '@widgets/gumyo/policy/policy'
import { POLICY_PAGE_TITLE } from '@widgets/gumyo/policy/policy.constant'

export const metadata = createPageMetadata('gumyo', { path: POLICY_PATH, title: POLICY_PAGE_TITLE })

const PolicyPage = () => <Policy />

export default PolicyPage
