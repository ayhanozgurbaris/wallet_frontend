import { useState } from 'react'

export default function CopyButton({ text, light = false }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // pano izni yoksa sessizce geç
    }
  }
  return (
    <button type="button" className={`btn btn-sm ${light ? 'btn-glass' : 'btn-ghost'}`} onClick={copy}>
      {copied ? 'Kopyalandı' : 'Kopyala'}
    </button>
  )
}
