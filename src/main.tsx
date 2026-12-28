import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { keepAppUpToDate } from './lib/appUpdate'

const root = document.getElementById('root')
if (!root) throw new Error('Root element #root not found')

keepAppUpToDate()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
