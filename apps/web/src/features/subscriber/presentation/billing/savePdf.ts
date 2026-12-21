import { jsPDF } from 'jspdf'
import { money } from '@/shared/format'
import type { DocumentData } from './document'

// Let the browser shape Arabic and mixed-direction text with the local fonts.
export async function savePdf(doc: DocumentData, name: string, qr?: HTMLCanvasElement | null) {
  await document.fonts.ready
  const pdf = new jsPDF('portrait', 'pt', 'a4')
  const lines = [['المشترك', name], ...doc.lines, ['المبلغ', money(doc.total)]]
  for (let offset = 0; offset < lines.length; offset += 16) {
    if (offset) pdf.addPage()
    const canvas = document.createElement('canvas')
    canvas.width = 1240
    canvas.height = 1754
    const c = canvas.getContext('2d')!
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 1240, 1754)
    c.direction = 'rtl'
    c.textAlign = 'right'
    c.fillStyle = '#0b192c'
    c.fillRect(0, 0, 1240, 205)
    c.fillStyle = '#ffd600'
    c.font = 'bold 54px "IBM Plex Sans Arabic"'
    c.fillText('تيّار', 1150, 123)
    c.fillStyle = '#fff'
    c.fillText(doc.title, 840, 123)
    lines.slice(offset, offset + 16).forEach(([key, value], i) => {
      const y = 260 + i * 82
      c.fillStyle = i % 2 ? '#fff' : '#f0f4f9'
      c.fillRect(68, y, 1104, 82)
      c.fillStyle = '#0b192c'
      c.font = '500 33px "Inter Variable","IBM Plex Sans Arabic"'
      c.textAlign = 'right'
      c.direction = 'rtl'
      c.fillText(key, 1140, y + 54, 350)
      c.textAlign = 'left'
      c.direction = /^[\da-f-]+$/i.test(value) ? 'ltr' : 'rtl'
      c.fillText(value, 100, y + 54, 650)
    })
    c.fillStyle = '#58697e'
    c.textAlign = 'right'
    c.direction = 'rtl'
    c.font = '28px "IBM Plex Sans Arabic"'
    c.fillText('تيّار  ·  مستند تجريبي  ·  جميع المبالغ بالليرة السورية', 1140, 1680)
    if (qr) c.drawImage(qr, 36, 23, 160, 160)
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', 0, 0, 595, 842)
  }
  pdf.save(doc.file + '.pdf')
}
