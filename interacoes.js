// Interações reconstruídas da página pública. Funciona sem framework e sem rede.
'use strict'
const one = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => [...root.querySelectorAll(selector)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const normalClick = e => !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0
const ready = () => document.documentElement.classList.add('fonts-ready')
document.fonts.ready.then(ready, ready)
setTimeout(ready, 1400)

function reveal(el) {
  if (el.matches('#contato svg')) el.setAttribute('data-drawn', '')
  else el.dataset.reveal = 'visible'
}
const animated = all('[data-reveal], #contato > svg')
if ('IntersectionObserver' in window && !reduced.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      reveal(entry.target)
      observer.unobserve(entry.target)
    }
  }, {rootMargin:'0px 0px -4% 0px'})
  animated.forEach(el => observer.observe(el))
} else animated.forEach(reveal)

// Navegação móvel e seção atual
const menu = one('#menu-principal')
const openMenu = one('[aria-controls="menu-principal"]')
openMenu.onclick = () => {
  menu.showModal()
  openMenu.setAttribute('aria-expanded','true')
}
menu.onclose = () => openMenu.setAttribute('aria-expanded','false')
all('a, button',menu).forEach(el => el.addEventListener('click', () => menu.close()))
matchMedia('(min-width:64rem)').addEventListener('change', e => {
  if (e.matches && menu.open) menu.close()
})
const items = all('header li a')
const sections = all('main section[id]')
let current
function updateNavigation() {
  const offset = one('header').offsetHeight + innerHeight * 0.24
  let id = ''
  for (const section of sections) if (section.getBoundingClientRect().top <= offset) id = section.id
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) id = 'contato'
  if (id === current) return
  current = id
  for (const anchor of items) {
    const active = anchor.hash === '#'+id
    anchor.classList.toggle('text-fg',active)
    anchor.classList.toggle('text-fg-muted',!active)
    if (active) anchor.setAttribute('aria-current','true')
    else anchor.removeAttribute('aria-current')
  }
}
addEventListener('scroll',updateNavigation,{passive:true})
addEventListener('resize',updateNavigation)
updateNavigation()

const toggle = one('[aria-controls="mais-projetos"]')
const panel = one('#mais-projetos')
panel.inert = true
toggle.onclick = () => {
  const open = panel.dataset.open !== 'true'
  toggle.setAttribute('aria-expanded',String(open))
  toggle.firstChild.nodeValue = open ? 'Mostrar menos' : 'Mostrar mais'
  one('path',toggle).setAttribute('d', open ? 'M12 19V5M5.5 11.5 12 5l6.5 6.5' : 'M12 5v14M5.5 12.5 12 19l6.5-6.5')
  panel.dataset.open = String(open)
  panel.inert = !open
}

// Rotação dos três destaques. O topo é o único card interativo.
const stack = all('.stack-card')
const deck = stack[0].parentElement
const prompts = stack.map(card => one('a',card).lastElementChild.cloneNode(true))
function cycle() {
  if (document.hidden || reduced.matches || !deck.offsetWidth || one('dialog[open]') ||
      deck.matches(':hover, :focus-within')) return
  for (const card of stack) {
    const next = (+card.dataset.slot + stack.length - 1) % stack.length
    if (next === stack.length-1) {
      card.dataset.recycling = ''
      setTimeout(() => delete card.dataset.recycling, 710)
    }
    card.dataset.slot = String(next)
    const anchor = one('a',card)
    anchor.classList.toggle('pointer-events-none',next !== 0)
    if (next) {
      anchor.tabIndex = -1
      anchor.setAttribute('aria-hidden','true')
    } else {
      anchor.removeAttribute('tabindex')
      anchor.removeAttribute('aria-hidden')
    }
    anchor.lastElementChild.replaceWith(prompts[next].cloneNode(true))
  }
}
setInterval(cycle, 4200)

// Repetição contínua dos logotipos, com pausa ao passar o mouse
const strip = one('.logo-loop')
const track = strip.firstElementChild
let offset = 0, lastTime = 0, speed = 0, width = 0
function resizeStrip() {
  width = track.firstElementChild.getBoundingClientRect().width
  if (!width) return
  const copies = Math.max(3, Math.ceil(strip.clientWidth/width)+1)
  while (track.children.length < copies) track.append(track.lastElementChild.cloneNode(true))
}
new ResizeObserver(resizeStrip).observe(track.firstElementChild)
addEventListener('resize', resizeStrip)
resizeStrip()
function frame(time) {
  const dt = Math.min((time-lastTime)/1000,0.05)
  lastTime = time
  if (!reduced.matches && width) {
    const target = strip.matches(':hover') ? 0 : 40
    speed += (target-speed) * (1-Math.exp(-dt/0.24))
    offset = (offset + speed * dt) % width
    track.style.transform = `translate3d(-${offset}px,0,0)`
  } else track.style.transform = ''
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// Players e janelas de vídeo
function start(video) {
  for (const other of all('video')) if (other !== video && !other.paused) other.pause()
  video.nextElementSibling.hidden = true
  video.controls = true
  video.focus({preventScroll:true})
  video.play().catch(() => { /* O usuário ainda pode usar os controles nativos. */ })
}
function reset(video) {
  video.pause()
  video.controls = false
  video.load()
  video.nextElementSibling.hidden = false
}
for (const video of all('video')) {
  video.nextElementSibling.onclick = () => start(video)
  video.onplay = () => {
    for (const other of all('video')) if (other !== video && !other.paused) other.pause()
  }
}
for (const trigger of all('a[aria-haspopup="dialog"]')) {
  const dialog = trigger.nextElementSibling
  const video = one('video',dialog)
  function close() {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return
    video?.pause()
    dialog.setAttribute('data-closing','')
    setTimeout(() => dialog.close(), reduced.matches ? 0 : 200)
  }
  trigger.onclick = event => {
    if (!normalClick(event) || !dialog.showModal) return
    event.preventDefault()
    const box = trigger.getBoundingClientRect()
    dialog.style.transformOrigin = `${box.left+box.width/2}px ${box.top+box.height/2}px`
    for (const playing of all('video')) if (!playing.paused) playing.pause()
    if (dialog === ccxp && !one('.case-panel', pages)) splitCaseArtwork()
    dialog.showModal()
    if (dialog === ccxp) {
      one('.ccxp-content', ccxp).scrollTop = 0
      setCaseLayout()
    }
    one('.overflow-y-auto',dialog).scrollTo(0, 0)
  }
  one('button[aria-label="Fechar"]',dialog).onclick = close
  dialog.onclick = event => { if (event.target === dialog) close() }
  dialog.oncancel = event => {event.preventDefault(); close()}
  dialog.onclose = () => {
    dialog.removeAttribute('data-closing')
    if (video) reset(video)
    trigger.focus({preventScroll:true})
  }
}

// Coordenadas do layout original de 1600px. Os recortes usam a mesma imagem
// de cada seção, preservando as fontes e o alinhamento do protótipo.
const caseRegions = [
  [[0, 520, 1010, 1600]],
  [[0, 155], [175, 810, 1600], [380, 562, 1040, 1600],
   [766, 505, 1600], [997, 400, 750, 1100, 1600]],
  [[0, 275], [290, 790, 1600], [510, 535, 1030, 1600],
   [853, 530, 1000, 1600], [1020, 1600]],
  [[0, 665, 1100, 1600]],
  [[0, 665, 1100, 1600]],
  [[0, 665, 1100, 1600]],
  [[0, 225], [244, 1600], [385, 444, 805, 1165, 1600]],
  [[0, 447, 850, 1600]],
  [[0, 260], [270, 790, 1600]],
  [[0, 260], [280, 800, 1600], [750, 1600], [895, 1600], [1045, 1600],
   [1180, 1600], [1320, 1600], [1465, 1600], [1600, 1600], [1790, 1600]],
  [[0, 300], [315, 790, 1600], [540, 1600]]
]

function splitCaseArtwork() {
  const images = all(':scope > img', pages)
  images.forEach((image, index) => {
    const panel = document.createElement('div')
    panel.className = 'case-panel'
    panel.style.aspectRatio = '1600 / ' + image.height
    const rows = caseRegions[index]
    rows.forEach(([top, ...edges], row) => {
      const bottom = rows[row + 1]?.[0] ?? image.height
      let left = 0
      edges.forEach((right, column) => {
        const part = document.createElement('div')
        part.className = 'case-piece'
        part.style.inset = top/image.height*100+'% '+(1600-right)/16+'% '+(image.height-bottom)/image.height*100+'% '+left/16+'%'
        part.style.backgroundImage = 'url("' + image.getAttribute('src') + '")'
        part.style.backgroundSize = 160000/(right-left)+'% '+image.height*100/(bottom-top)+'%'
        part.style.backgroundPosition = (left ? left/(1600-right+left)*100 : 0)+'% '+(top ? top/(image.height-bottom+top)*100 : 0)+'%'
        part.style.setProperty('--delay', column * 85 + 'ms')
        panel.append(part)
        left = right
      })
    })
    image.replaceWith(panel)
  })
}

const ccxp = one('.ccxp')
const pages = one('#ccxp-paginas')
const zoom = one('[aria-controls="ccxp-leitor"]')
const reader = one('.overflow-y-auto', ccxp)
const compact = matchMedia('(width < 64rem)')
const progress = one('.case-progress')
const story = one('.ccxp-text', ccxp)
let caseFrame = 0
let caseObserver

function updateCase() {
  caseFrame = 0
  const offset = reader.scrollTop
  const range = reader.scrollHeight - reader.clientHeight
  progress.style.transform = 'scaleX(' + (range ? offset / range : 0) + ')'
  const shift = reduced.matches ? 0 : Math.min(offset * .23, reader.clientWidth * .13)
  ccxp.style.setProperty('--shift', shift + 'px')
}

function scheduleCase() {
  if (ccxp.open && !caseFrame) caseFrame = requestAnimationFrame(updateCase)
}

function revealCase() {
  caseObserver?.disconnect()
  ccxp.classList.remove('animating')
  if (reduced.matches || !ccxp.open || !('IntersectionObserver' in window)) return
  const elements = all('.case-piece, .ccxp-text section > *, .case-heading', ccxp)
  caseObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('arrived')
      caseObserver.unobserve(entry.target)
    }
  }, {root:reader, rootMargin:'0px 0px -3% 0px'})
  for (const el of elements) {
    el.classList.remove('arrived')
    caseObserver.observe(el)
  }
  ccxp.classList.add('animating')
}

function setCaseLayout() {
  const mobile = compact.matches
  story.classList.toggle('reading', mobile)
  pages.hidden = mobile
  reader.scrollTo(0,0)
  revealCase()
  scheduleCase()
}

zoom.onclick = () => {
  const position = reader.scrollTop / reader.scrollHeight
  const expanded = ccxp.classList.toggle('expanded')
  zoom.setAttribute('aria-pressed', String(expanded))
  zoom.textContent = expanded ? 'Restaurar' : 'Ampliar'
  reader.scrollTop = position * reader.scrollHeight
  scheduleCase()
}
reader.addEventListener('scroll',scheduleCase,{passive:true})
compact.addEventListener('change',setCaseLayout)
reduced.addEventListener('change', () => {
  revealCase()
  scheduleCase()
})
addEventListener('resize', scheduleCase)
ccxp.addEventListener('close', () => {
  caseObserver?.disconnect()
  cancelAnimationFrame(caseFrame)
  caseFrame = 0
  ccxp.classList.remove('expanded')
  zoom.setAttribute('aria-pressed', 'false')
  zoom.textContent = 'Ampliar'
  ccxp.classList.remove('animating')
  ccxp.style.removeProperty('--shift')
})

const reel = one('#showreel video')
const cover = reel.nextElementSibling
const original = [reel.getAttribute('src'),reel.getAttribute('aria-label')]
const clips = all('#showreel li a')
const info = document.createElement('div')
info.className = 'mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-caption'
info.innerHTML = '<p class="text-fg-muted">Tocando: <span class="text-fg"></span></p><button type="button" class="hit-area inline-flex items-center gap-1.5 text-accent hover:underline"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" stroke="currentColor" stroke-width="1.75" class="size-3.5"><path d="M19 12H5M11.5 5.5 5 12l6.5 6.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>Voltar ao showreel</button>'
function selectClip(selected) {
  for (const clip of clips) {
    const active = clip === selected
    if (active) clip.setAttribute('aria-current','true')
    else clip.removeAttribute('aria-current')
    clip.firstElementChild.classList.toggle('border-line-strong',!active)
    clip.firstElementChild.classList.toggle('border-accent',active)
  }
  reel.pause()
  if (!selected) {
    info.remove()
    reel.setAttribute('src',original[0])
    reel.setAttribute('aria-label',original[1])
    reset(reel)
    cover.focus({preventScroll:true})
    return
  }
  const name = one('.text-sm',selected).textContent
  one('span',info).textContent = name
  reel.parentElement.after(info)
  reel.src = selected.getAttribute('href')
  reel.setAttribute('aria-label',name)
  start(reel)
  const bounds = reel.getBoundingClientRect()
  if (bounds.top < one('header').offsetHeight || bounds.bottom > innerHeight) {
    reel.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'})
  }
}
for (const clip of clips) clip.onclick = event => {
  if (!normalClick(event)) return
  event.preventDefault()
  selectClip(clip)
}
one('button',info).onclick = () => selectClip(null)

