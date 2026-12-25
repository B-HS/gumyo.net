import { requireHubUser } from '@entities/auth/require-viewer.server'
import { MY_PAGE_PATH } from '@shared/storage/constants/site'
import { MyPage } from '@widgets/storage/my-page/my-page.client'

const MyPagePage = async () => {
    const user = await requireHubUser({ nextPath: MY_PAGE_PATH })

    return <MyPage initialUser={user} />
}

export default MyPagePage
