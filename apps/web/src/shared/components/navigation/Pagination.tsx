import { Button } from '../ui/Button'
export function Pagination({
  page,
  pages,
  change,
}: {
  page: number
  pages: number
  change: (n: number) => void
}) {
  return (
    <nav className="between" aria-label="الصفحات">
      <Button
        size="compact"
        variant="secondary"
        disabled={page <= 1}
        onClick={() => change(page - 1)}
      >
        السابق
      </Button>
      {page} من {pages}
      <Button
        size="compact"
        variant="secondary"
        disabled={page >= pages}
        onClick={() => change(page + 1)}
      >
        التالي
      </Button>
    </nav>
  )
}
