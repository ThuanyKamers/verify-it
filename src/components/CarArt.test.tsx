import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CarArt, type CarView } from './CarArt'

describe('CarArt', () => {
  const views: CarView[] = ['side', 'front', 'rear', 'cabin']

  it.each(views)('desenha a vista %s como ilustração decorativa', (view) => {
    const out = renderToStaticMarkup(<CarArt view={view} body="#336699" sky={0} />)
    expect(out).toMatch(/^<svg/)
    expect(out).toContain('aria-hidden="true"')
    expect(out).toContain(`url(#sky-${view}-0-336699)`)
  })

  it('dá ids diferentes a cada combinação, para várias ilustrações na mesma página', () => {
    const a = renderToStaticMarkup(<CarArt view="side" body="#336699" sky={1} />)
    const b = renderToStaticMarkup(<CarArt view="side" body="#993366" sky={1} />)
    expect(a).toContain('id="sky-side-1-336699"')
    expect(b).toContain('id="sky-side-1-993366"')
  })

  it('reaproveita os céus em ciclo e clareia/escurece a cor sem sair de 00–ff', () => {
    const first = renderToStaticMarkup(<CarArt view="side" body="#ffffff" sky={0} />)
    const wrapped = renderToStaticMarkup(<CarArt view="side" body="#ffffff" sky={4} />)
    expect(wrapped).toContain('stop-color="#cfe3f2"')
    expect(first).toContain('stop-color="#cfe3f2"')
    expect(first).toContain('#ffffff')
    expect(first).toContain('#d7d7d7')
    const black = renderToStaticMarkup(<CarArt view="side" body="#000000" sky={0} />)
    expect(black).toContain('#232323')
  })
})
