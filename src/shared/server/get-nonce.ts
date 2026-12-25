import 'server-only'
import { headers } from 'next/headers'
import { NONCE_REQUEST_HEADER } from '@shared/constants/site'

export const getNonce = async () => (await headers()).get(NONCE_REQUEST_HEADER) ?? undefined
