import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITES } from '@shared/constants/site'

export const metadata: Metadata = { title: { absolute: `페이지를 찾을 수 없습니다 | ${SITES.gumyo.name}` } }

const HomePage = () => notFound()

export default HomePage
