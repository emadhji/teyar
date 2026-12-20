import { http } from './api'
export const downloadAttachment = async (id: number, extension: string) => {
  const response = await http.get('/objections/' + id + '/attachment', { responseType: 'blob' })
  const url = URL.createObjectURL(response.data),
    a = document.createElement('a')
  a.href = url
  a.download = 'objection-' + id + '.' + extension
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
