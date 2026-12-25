import { notFound } from 'next/navigation'

export { metadata } from '@app/sites/keyboard-studio/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
