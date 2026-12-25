import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Leaders } from './Leaders'

describe('Leaders', () => {
  it('mostra cada linha como termo e valor, com o pontilhado escondido de leitores de tela', () => {
    const out = renderToStaticMarkup(
      <Leaders rows={[{ label: 'Placa', value: 'ABC1D23' }, { label: 'Ano', value: <b>2020</b> }]} />,
    )
    expect(out).toContain('<dl class="leaders">')
    expect(out).toContain('<dt>Placa</dt><span class="fill" aria-hidden="true"></span><dd>ABC1D23</dd>')
    expect(out).toContain('<dd><b>2020</b></dd>')
  })

  it('não mostra nada além da lista quando não há linhas', () => {
    expect(renderToStaticMarkup(<Leaders rows={[]} />)).toBe('<dl class="leaders"></dl>')
  })
})
