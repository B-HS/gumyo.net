import { redirect } from 'next/navigation'
import { APP_PATH } from '@shared/memo/constants/site'

const HomePage = () => redirect(APP_PATH)

export default HomePage
