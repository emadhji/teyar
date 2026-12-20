import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { api, queries } from '@/services/api'
import './index.css'

// Development connectivity check only. No subscriber data before authentication.
function Connection() {
  const { isPending, data } = useQuery({
    queryKey: ['health'],
    queryFn: api.health,
    retry: 5,
    retryDelay: 2000,
  })
  return (
    <output aria-live="polite">
      {isPending
        ? 'جارٍ التحقق من الاتصال…'
        : data?.database === 'connected'
          ? 'تيار · قاعدة البيانات متصلة'
          : 'تعذّر الاتصال بخدمة البيانات'}
    </output>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queries}>
        <Connection />
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
)
