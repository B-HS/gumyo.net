import { requireHubUser } from '@entities/auth/require-viewer.server'
import { Home } from '@widgets/rirekisyo/home/home'

const HOME_PATH = '/'

const HomePage = async () => {
    await requireHubUser({ nextPath: HOME_PATH })

    return <Home />
}

export default HomePage
