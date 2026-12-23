import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Arabic start screen', () => {
  it('renders the Arabic title and flow on an RTL page', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html).toContain('مختبر الكيمياء الافتراضي')
    expect(html).toContain('ابدأ')
  })

  it('hides the pre-start note until the user starts', () => {
    expect(renderToStaticMarkup(<App />)).not.toContain('قبل أن تبدأ')
  })
})
