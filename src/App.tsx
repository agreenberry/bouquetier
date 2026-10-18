import { Bouquetier } from './components/Bouquetier'
import { Gallery } from './components/Gallery'
import { MissingPage } from './components/MissingPage'
import { pageFor } from './lib/pages'
import './bouquetier.css'

export default function App() {
  const page = pageFor(window.location.pathname)
  if (page === 'gallery') return <Gallery />
  if (page === 'missing') return <MissingPage />
  return <Bouquetier />
}
