import { describe, expect, it } from 'vitest'
import { seedState } from './seed'
import { parseListingUrl } from './url'
import { isValidPlate, isValidRenavam, isValidVin } from './validation'

// The sample data is what every visitor sees first, so it has to pass the same
// rules that a real seller's registration goes through.
describe('sample data', () => {
  const state = seedState()

  it('uses unique check ids', () => {
    const ids = state.listings.map((l) => l.checkId)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('registers each link only once', () => {
    const keys = state.listings.map((l) => l.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('gives every vehicle a valid plate, VIN and RENAVAM', () => {
    for (const l of state.listings) {
      expect(isValidPlate(l.plate), `${l.checkId} plate ${l.plate}`).toBe(true)
      expect(isValidVin(l.vin), `${l.checkId} VIN ${l.vin}`).toBe(true)
      expect(isValidRenavam(l.renavam), `${l.checkId} RENAVAM ${l.renavam}`).toBe(true)
    }
  })

  it('stores the site and key that the URL parser would produce', () => {
    for (const l of state.listings) {
      const parsed = parseListingUrl(l.url)
      expect(parsed, l.url).not.toBeNull()
      expect(parsed!.site, l.url).toBe(l.site)
      expect(parsed!.key, l.url).toBe(l.key)
    }
  })

  it('keeps at most one active listing of a vehicle per site', () => {
    const seen = new Set<string>()
    for (const l of state.listings.filter((x) => x.status === 'active')) {
      const id = `${l.vin}@${l.site}`
      expect(seen.has(id), id).toBe(false)
      seen.add(id)
    }
  })
})
