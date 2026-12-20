export function csvText(rows: (string | number)[][]) {
  return rows
    .map((row) =>
      row
        .map((v) => {
          const text = typeof v === 'string' && /^\s*[=+@-]/.test(v) ? "'" + v : String(v)
          return '"' + text.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
}
export function csvDownload(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', csvText(rows)], { type: 'text/csv;charset=utf-8' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
