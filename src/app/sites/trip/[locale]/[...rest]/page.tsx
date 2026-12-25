import { notFound } from 'next/navigation'

export { generateMetadata } from '@app/sites/trip/[locale]/not-found'

const CatchAllPage = () => notFound()

export default CatchAllPage
