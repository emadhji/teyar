import { useSearchParams } from 'react-router-dom'
import { Home } from './Home'
import { EnergyPanel } from './energy/EnergyPanel'
import { WalletPage, Payments } from './billing/WalletPage'
import { Invoices } from './billing/Invoices'
import { Notifications } from './account/Notifications'
import { Profile } from './account/Profile'
import { Tickets } from './support/Tickets'
import '@/shared/design-system/portal.css'
export default function Subscriber({ page }: { page: string }) {
  const [params] = useSearchParams()
  switch (page) {
    case 'meters':
    case 'consumption':
      return <EnergyPanel key={page} page={page} initial={params.get('meter') ?? ''} />
    case 'invoices':
      return <Invoices />
    case 'payments':
      return <Payments />
    case 'wallet':
      return <WalletPage />
    case 'objections':
    case 'faults':
      return <Tickets key={page} kind={page} />
    case 'profile':
    case 'settings':
      return <Profile settings={page === 'settings'} />
    case 'notifications':
      return <Notifications />
    default:
      return <Home />
  }
}
