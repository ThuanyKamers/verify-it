import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider } from '../i18n'
import { seedState } from '../lib/seed'
import { ListingCopyPage } from './ListingCopyPage'

const state = seedState()
const render = (checkId: string) =>
  renderToStaticMarkup(
    <I18nProvider>
      <ListingCopyPage state={state} checkId={checkId} />
    </I18nProvider>,
  )

/** Classe do contêiner raiz de cada cópia de anúncio. */
const rootClass = (html: string) => html.match(/<div class="(mp(?: [a-z]+)?)"/)?.[1]

describe('ListingCopyPage', () => {
  it.each([
    ['VI-D2M7UC', 'kleinanzeigen.de', 'mp ka'],
    ['VI-R8TW3E', 'mobile.de', 'mp mo'],
    ['VI-F3B9WZ', 'autoscout24.de', 'mp as'],
    ['VI-C5H3RV', 'leboncoin.fr', 'mp lbc'],
    ['VI-H4M2XA', 'facebook.com', 'mp fb'],
    ['VI-7K3P9Q', 'olx.pt', 'mp cl'],
    ['VI-W7G2WM', 'webmotors.com.br', 'mp cl'],
  ])('abre %s (%s) no estilo do site de origem', (checkId, site, expected) => {
    expect(state.listings.find((l) => l.checkId === checkId)?.site).toBe(site)
    expect(rootClass(render(checkId))).toBe(expected)
  })

  it('usa o tema do site nos classificados genéricos', () => {
    expect(render('VI-B5QD8F')).toContain('data-site="standvirtual"')
    expect(render('VI-Q9C4ML')).toContain('data-site="mercadolivre"')
  })

  it('cai na página do Marketplace quando o código não existe', () => {
    expect(rootClass(render('VI-NAOEXISTE'))).toBe('mp')
  })
})
