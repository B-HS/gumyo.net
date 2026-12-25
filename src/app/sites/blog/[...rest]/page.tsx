import { notFound } from 'next/navigation'

export { metadata } from '@app/sites/blog/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
