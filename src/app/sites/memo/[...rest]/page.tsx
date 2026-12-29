import { notFound } from 'next/navigation'

export { generateMetadata } from '@app/sites/memo/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
