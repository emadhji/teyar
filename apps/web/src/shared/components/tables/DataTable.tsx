import { useState, type ReactNode } from 'react'
import { EmptyState } from '../feedback/States'
import { Pagination } from '../navigation/Pagination'
export function DataTable({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  const [selected, set] = useState(1),
    pages = Math.ceil(rows.length / 8),
    page = Math.min(pages, selected)
  if (!rows.length) return <EmptyState />
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice((page - 1) * 8, page * 8).map((cells, i) => (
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
