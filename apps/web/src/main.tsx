import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { App } from './app/router/App'
import { queries } from './app/providers/session'
import './index.css'
document.documentElement.dataset.theme = localStorage.getItem('teyar-theme') ?? 'light'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queries}>
        <App />
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
)
