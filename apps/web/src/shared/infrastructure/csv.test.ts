import { it, expect } from 'vitest'
import { csvText } from './csv'
it('preserves numeric amounts and quotes names in exports', () => {
  expect(
    csvText([
      ['حلب، "أ"', -50],
      ['=1', 0],
    ]),
  ).toBe('"حلب، ""أ""","-50"\r\n"\'=1","0"')
})
