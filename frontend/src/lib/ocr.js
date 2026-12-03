/**
 * On-device OCR for agricultural reports.
 *
 * Tesseract.js is a free, open-source WebAssembly build of Tesseract. It runs
 * in the browser, so the report photo never leaves the farmer's phone. The
 * recognised text is then structured by the backend (/api/ocr/parse), which
 * refuses to fill in missing values.
 */

import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

const MAX_PDF_PAGES = 5
const MAX_IMAGE_WIDTH = 2200

/** Downscale a large camera frame so OCR stays quick on phones. */
async function shrink(dataUrl) {
  const image = await loadImage(dataUrl)
  if (image.width <= MAX_IMAGE_WIDTH) return dataUrl

  const scale = MAX_IMAGE_WIDTH / image.width
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.92)
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('imageLoadFailed'))
    image.src = src
  })
}

/** Fail instead of spinning forever if the PDF worker never comes up. */
function withTimeout(task, ms) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('pdfTimeout')), ms)
  })
  return Promise.race([task, timeout]).finally(() => clearTimeout(timer))
}

/** Render PDF pages to JPEG data URLs so scanned PDFs can be OCR'd too. */
export function pdfToImages(file, onProgress = () => {}) {
  return withTimeout(renderPdf(file, onProgress), 20000)
}

async function renderPdf(file, onProgress) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = await pdfjs.getDocument({ data }).promise
  const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES)
  const images = []

  for (let number = 1; number <= pageCount; number += 1) {
    onProgress({ page: number, pageCount })
    const page = await pdf.getPage(number)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const context = canvas.getContext('2d')
    await page.render({ canvasContext: context, viewport }).promise
    images.push({
      id: `pdf-${number}-${Date.now()}`,
      dataUrl: canvas.toDataURL('image/jpeg', 0.92),
      label: `PDF ${number}`,
    })
  }

  return { images, pageCount: pdf.numPages, truncated: pdf.numPages > MAX_PDF_PAGES }
}

export async function imageFileToPage(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('fileReadFailed'))
    reader.readAsDataURL(file)
  })
  const image = await loadImage(dataUrl)
  return {
    id: `upload-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    dataUrl,
    width: image.width,
    height: image.height,
    label: file.name,
  }
}

/**
 * Recognise every captured page with one Tesseract worker.
 * Returns the joined text and the engine's own confidence per page.
 */
export async function recognisePages(pages, onProgress = () => {}) {
  const { createWorker } = await import('tesseract.js')

  onProgress({ stage: 'loading', progress: 0 })
  const worker = await createWorker('eng', 1, {
    logger: (message) => {
      if (message.status === 'recognizing text') {
        onProgress({ stage: 'recognising', progress: message.progress ?? 0 })
      }
    },
  })

  const texts = []
  const confidences = []
  try {
    for (let index = 0; index < pages.length; index += 1) {
      onProgress({ stage: 'recognising', progress: 0, page: index + 1, pages: pages.length })
      const prepared = await shrink(pages[index].dataUrl)
      const { data } = await worker.recognize(prepared)
      texts.push(data.text || '')
      confidences.push(data.confidence ?? null)
    }
  } finally {
    await worker.terminate()
  }

  const text = texts.join('\n\n')
  const confidence = confidences.length
    ? Math.round(confidences.reduce((sum, value) => sum + (value || 0), 0) / confidences.length)
    : null

  return { text, confidence, pageCount: pages.length }
}

export const OCR_LIMITS = { MAX_PDF_PAGES, MAX_IMAGE_WIDTH }
