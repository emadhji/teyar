import { Link, useLocation, type LinkProps } from 'react-router-dom'
export function StaffLink({ to, ...props }: LinkProps) {
  const admin = useLocation().pathname.startsWith('/admin/')
  return (
    <Link
      {...props}
      to={admin && typeof to === 'string' ? to.replace('/accountant/', '/admin/') : to}
    />
  )
}
