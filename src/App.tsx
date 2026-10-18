import { Bouquetier } from './components/Bouquetier'
import { FlowerDetails } from './components/FlowerDetails'
import { Herbarium } from './components/Herbarium'
import { MissingPage } from './components/MissingPage'
import { pageFor } from './lib/pages'
import './bouquetier.css'

export default function App() {
  const page = pageFor(window.location.pathname)
  if (page.kind === 'herbarium') return <Herbarium />
  if (page.kind === 'flower') return <FlowerDetails id={page.id} />
  if (page.kind === 'missing') return <MissingPage />
  return <Bouquetier />
}
