import { createRoot } from 'react-dom/client'
import App from './App.tsx'

// StrictMode intentionally omitted during the literal legacy boot port:
// the original script attaches document listeners and is not idempotent.
createRoot(document.getElementById('root')!).render(<App />)
