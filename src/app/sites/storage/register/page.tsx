import { redirect } from 'next/navigation'
import { LOGIN_PATH } from '@shared/storage/constants/site'

const RegisterPage = () => redirect(LOGIN_PATH)

export default RegisterPage
