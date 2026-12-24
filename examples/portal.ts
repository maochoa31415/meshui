const DEFAULT_DEMO = 'basic_setup'

function initPortal(): void {
  const menu = document.getElementById('menu')
  const toggleBtn = document.getElementById('toggle-btn')
  const searchInput = document.getElementById('example-search')
  const emptyState = document.getElementById('empty-state')
  const countBadge = document.getElementById('examples-count')
  const standaloneLink = document.getElementById('standalone-link')
  const loader = document.getElementById('iframe-loader')
  const iframe = document.getElementById('demo-frame')

  if (
    !(iframe instanceof HTMLIFrameElement)
    || !(standaloneLink instanceof HTMLAnchorElement)
  ) {
    return
  }

  const items = Array.from(
    document.querySelectorAll<HTMLLIElement>('#examples-list li'),
  )

  if (countBadge) {
    countBadge.textContent = `${items.length} demos`
  }

  for (const item of items) {
    const label = item.textContent?.trim() ?? ''

    if (label.startsWith('.')) {
      item.classList.add('is-prop')
    }
  }

  let menuOpen = false

  const setMenuOpen = (open: boolean): void => {
    menuOpen = open
    menu?.classList.toggle('is-open', open)

    if (toggleBtn) {
      toggleBtn.textContent = open ? 'Close ▴' : 'Examples ▾'
      toggleBtn.setAttribute('aria-expanded', String(open))
    }
  }

  const selectDemoById = (demoId: string): void => {
    const targetItem = items.find((node) => node.title === demoId) ?? items[0]

    if (!targetItem) {
      return
    }

    const resolvedId = targetItem.title

    loader?.classList.add('is-loading')
    iframe.src = `./${resolvedId}.html`
    standaloneLink.href = `./${resolvedId}.html`

    if (window.location.hash.slice(1) !== resolvedId) {
      window.location.hash = resolvedId
    }

    for (const node of items) {
      node.classList.toggle('selected-view', node === targetItem)
    }
  }

  iframe.addEventListener('load', () => {
    loader?.classList.remove('is-loading')
  })

  toggleBtn?.addEventListener('click', () => {
    setMenuOpen(!menuOpen)
  })

  for (const item of items) {
    item.addEventListener('click', () => {
      selectDemoById(item.title)

      if (menuOpen) {
        setMenuOpen(false)
      }
    })
  }

  if (searchInput instanceof HTMLInputElement) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim().toLowerCase()
      let visibleCount = 0

      for (const item of items) {
        const label = (item.textContent ?? '').toLowerCase()
        const id = item.title.toLowerCase()
        const matches = query === '' || label.includes(query) || id.includes(query)

        item.classList.toggle('is-hidden', !matches)

        if (matches) {
          visibleCount++
        }
      }

      emptyState?.classList.toggle('is-visible', visibleCount === 0)
    })
  }

  window.addEventListener('hashchange', () => {
    const currentHash = window.location.hash.slice(1) || DEFAULT_DEMO

    selectDemoById(currentHash)
  })

  const initialHash = window.location.hash.slice(1) || DEFAULT_DEMO

  selectDemoById(initialHash)
}

initPortal()
