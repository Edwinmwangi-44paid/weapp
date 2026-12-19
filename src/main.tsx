import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(//here the whole app is rendered
  <StrictMode>
    <App />
  </StrictMode>,
)
