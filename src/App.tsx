import { Bouquetier } from './components/Bouquetier'
import { FlowerDetails } from './components/FlowerDetails'
import { Gallery } from './components/Gallery'
import { MissingPage } from './components/MissingPage'
import { pageFor } from './lib/pages'
import './bouquetier.css'

export default function App() {
  const page = pageFor(window.location.pathname)
  if (page.kind === 'gallery') return <Gallery />
  if (page.kind === 'flower') return <FlowerDetails id={page.id} />
  if (page.kind === 'missing') return <MissingPage />
  return <Bouquetier />
}
