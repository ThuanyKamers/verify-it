import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// GSAP e Lenis são trocados por dublês: o teste só confere a ligação entre eles.
const ticker = { add: vi.fn(), remove: vi.fn(), lagSmoothing: vi.fn() }
const lenisInstances: { on: ReturnType<typeof vi.fn>; raf: ReturnType<typeof vi.fn>; destroy: ReturnType<typeof vi.fn>; scrollTo: ReturnType<typeof vi.fn> }[] = []

vi.mock('gsap', () => ({ gsap: { registerPlugin: vi.fn(), ticker } }))
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { update: vi.fn() } }))
vi.mock('lenis', () => ({
  default: vi.fn(function (this: unknown) {
    const instance = { on: vi.fn(), raf: vi.fn(), destroy: vi.fn(), scrollTo: vi.fn() }
    lenisInstances.push(instance)
    return instance
  }),
}))

function fakeWindow(reduced: boolean) {
  const win = { matchMedia: vi.fn(() => ({ matches: reduced })), scrollTo: vi.fn() }
  vi.stubGlobal('window', win)
  return win
}

async function load() {
  vi.resetModules()
  return import('./smoothScroll')
}

beforeEach(() => {
  lenisInstances.length = 0
  vi.clearAllMocks()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('startSmoothScroll', () => {
  it('liga o Lenis ao ticker do GSAP e desliga ao limpar', async () => {
    fakeWindow(false)
    const { startSmoothScroll } = await load()
    const stop = startSmoothScroll()

    expect(lenisInstances).toHaveLength(1)
    const [lenis] = lenisInstances
    expect(lenis.on).toHaveBeenCalledWith('scroll', expect.any(Function))
    expect(ticker.add).toHaveBeenCalledTimes(1)
    expect(ticker.lagSmoothing).toHaveBeenCalledWith(0)

    // O ticker do GSAP passa segundos; o Lenis espera milissegundos.
    const tick = ticker.add.mock.calls[0][0] as (time: number) => void
    tick(2)
    expect(lenis.raf).toHaveBeenCalledWith(2000)

    stop()
    expect(ticker.remove).toHaveBeenCalledWith(tick)
    expect(lenis.destroy).toHaveBeenCalledTimes(1)
  })

  it('não cria uma segunda instância enquanto a primeira está ativa', async () => {
    fakeWindow(false)
    const { startSmoothScroll } = await load()
    const stop = startSmoothScroll()
    const again = startSmoothScroll()
    expect(lenisInstances).toHaveLength(1)

    again()
    expect(lenisInstances[0].destroy).not.toHaveBeenCalled()

    stop()
    startSmoothScroll()
    expect(lenisInstances).toHaveLength(2)
  })

  it('respeita quem prefere menos movimento', async () => {
    const win = fakeWindow(true)
    const { startSmoothScroll } = await load()
    startSmoothScroll()
    expect(win.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
    expect(lenisInstances).toHaveLength(0)
    expect(ticker.add).not.toHaveBeenCalled()
  })
})

describe('scrollToTop', () => {
  it('usa o Lenis, sem animação, quando o scroll suave está ativo', async () => {
    const win = fakeWindow(false)
    const { scrollToTop, startSmoothScroll } = await load()
    startSmoothScroll()
    scrollToTop()
    expect(lenisInstances[0].scrollTo).toHaveBeenCalledWith(0, { immediate: true })
    expect(win.scrollTo).not.toHaveBeenCalled()
  })

  it('usa o scroll nativo quando o scroll suave está desligado', async () => {
    const win = fakeWindow(true)
    const { scrollToTop, startSmoothScroll } = await load()
    startSmoothScroll()
    scrollToTop()
    expect(win.scrollTo).toHaveBeenCalledWith(0, 0)
  })
})
