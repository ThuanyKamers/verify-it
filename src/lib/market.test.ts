import { describe, expect, it } from 'vitest'
import { MARKET_SITE, marketUrl } from './market'

describe('marketUrl', () => {
  it('monta o link público do anúncio no marketplace do Verify It', () => {
    expect(marketUrl('chk-123')).toBe('https://thuanykamers.github.io/verify-it/#/market/chk-123')
  })

  it('usa o mesmo domínio exposto em MARKET_SITE', () => {
    expect(new URL(marketUrl('abc')).hostname).toBe(MARKET_SITE)
  })
})
