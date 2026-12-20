import { useState, type ReactNode } from 'react'
import { EmptyState } from '../feedback/States'
import { Pagination } from '../navigation/Pagination'
export function DataTable({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  const [selected, set] = useState(1),
    [size, resize] = useState(8),
    pages = Math.ceil(rows.length / size),
    page = Math.min(pages, selected)
  if (!rows.length) return <EmptyState />
  return (
    <>
      {rows.length > 8 && (
        <div className="between table-tools">
          <small aria-live="polite">
            عرض {(page - 1) * size + 1} – {Math.min(rows.length, page * size)} من {rows.length}
          </small>
          <label>
            صفوف الصفحة{' '}
            <select
              value={size}
              onChange={(e) => {
                resize(Number(e.target.value))
                set(1)
              }}
            >
              {[8, 16, 32, 64].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      <div className="scroll" tabIndex={0} role="region" aria-label={columns.join('، ')}>
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th scope="col" key={c}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice((page - 1) * size, page * size).map((cells, i) => (
              <tr key={i}>
                {cells.map((v, j) => (
                  <td data-label={columns[j]} key={columns[j]}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && <Pagination page={page} pages={pages} change={set} />}
    </>
  )
}
