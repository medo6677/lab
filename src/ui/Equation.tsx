import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import 'katex/dist/contrib/mhchem.mjs'

interface EquationProps {
  mhchem: string
  className?: string
}

export function Equation({ mhchem, className = '' }: EquationProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(mhchem, {
        throwOnError: false,
        displayMode: false,
        strict: false,
      })
    } catch {
      return ''
    }
  }, [mhchem])

  if (html === '') {
    return (
      <span dir="ltr" className={className}>
        {mhchem}
      </span>
    )
  }

  return (
    <span
      dir="ltr"
      className={`inline-block ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
