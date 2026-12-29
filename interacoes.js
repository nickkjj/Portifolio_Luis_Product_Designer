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
const siteHeader = one('header.sticky')
const items = all('header li a')
const sections = all('main section[id]')
let current
function updateNavigation() {
  siteHeader.classList.toggle('scrolled', scrollY > 0)
  const offset = siteHeader.offsetHeight + innerHeight * 0.24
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

// Reaproveita os três destaques com vídeo e os links da vitrine.
const stack = all('.stack-card')
const deck = stack[0].parentElement
const figma = one('a',stack[1]).lastElementChild

function addProject(link, title, category, image, label) {
  const card = document.createElement('div')
  card.className = stack[0].className
  card.dataset.slot = String(stack.length)
  const anchor = one('a',stack[0]).cloneNode(true)
  anchor.href = link.href
  anchor.setAttribute('aria-label', label + ': ' + title)
  anchor.removeAttribute('aria-haspopup')
  if (!link.target) {
    anchor.removeAttribute('target')
    anchor.removeAttribute('rel')
  }
  if (link.hasAttribute('aria-haspopup')) {
    anchor.addEventListener('click', event => {
      if (!normalClick(event)) return
      event.preventDefault()
      link.click()
    })
  }
  one('img',anchor).src = image
  const [name, caption] = anchor.children[1].children
  name.textContent = title
  caption.textContent = category
  const action = figma.cloneNode(false)
  action.textContent = label
  anchor.lastElementChild.replaceWith(action)
  anchor.tabIndex = -1
  anchor.setAttribute('aria-hidden','true')
  anchor.classList.add('pointer-events-none')
  card.append(anchor)
  deck.append(card)
  stack.push(card)
}

const feature = one('.ccxp-feature')
addProject(feature, feature.getAttribute('aria-label').replace('Abrir estudo de caso ', ''),
  'Webapp', one('img',feature).src, 'Ver case')
for (const article of all('#projetos article')) {
  const link = one('a',article)
  const existing = stack.find(card => one('a',card).href === link.href)
  if (existing) {
    one('img',existing).src = one('img',link).src
    continue
  }
  const title = one('h3,h4',article)
  const duration = link.textContent.match(/\d+:\d+/)
  const category = title.nextElementSibling.textContent
  const action = duration ? 'Assistir' : link.target === '_blank' ? 'Ver no Figma' : 'Ver case'
  addProject(link, title.textContent, duration ? category + ' · ' + duration[0] : category,
    one('img',link).src, action)
}
const playPrompt = one('a',stack[0]).lastElementChild
const prompts = stack.map(card => {
  const anchor = one('a',card)
  return anchor.hasAttribute('aria-haspopup') ? playPrompt : anchor.lastElementChild
})
// O toque vertical continua reservado à rolagem da página.
function enableDrag(container, moveDrag, finishDrag) {
  let pointer = null
  let blockClick = false
  container.addEventListener('dragstart', event => event.preventDefault())
  container.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('dialog')) return
    blockClick = false
    pointer = {id:event.pointerId, x:event.clientX, y:event.clientY}
  })
  container.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return
    if (event.buttons === 0) {
      release(event)
      return
    }
    const dx = event.clientX - pointer.x
    const dy = event.clientY - pointer.y
    if (!container.hasAttribute('data-dragging')) {
      if (Math.hypot(dx,dy) < 6) return
      if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
        pointer = null
        return
      }
      container.setPointerCapture(event.pointerId)
      container.dataset.dragging = ''
      blockClick = true
    }
    moveDrag(dx,dy)
  })
  function release(event) {
    if (pointer?.id !== event.pointerId) return
    if (event.type === 'lostpointercapture' && event.target !== container) return
    pointer = null
    if (!container.hasAttribute('data-dragging')) return
    delete container.dataset.dragging
    finishDrag(event.type === "pointerup")
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    container.addEventListener(type, release)
  }
  container.addEventListener('click', event => {
    if (blockClick && event.detail) {
      event.preventDefault()
      event.stopPropagation()
    }
    blockClick = false
  }, true)
}

// As duas janelas recortam a mesma sequência em escalas fixas.
function deckWindow(name) {
  const layer = document.createElement('div')
  layer.className = 'deck-window ' + name
  deck.append(layer)
  return layer
}
const featured = deckWindow('featured')
const compact = deckWindow('compact')
compact.inert = true
const smallCards = stack.map(card => {
  featured.append(card)
  const copy = document.createElement('div')
  copy.className = card.className
  const link = one('a',card).cloneNode(true)
  link.removeAttribute('aria-haspopup')
  link.lastElementChild.replaceWith(figma.cloneNode(true))
  copy.append(link)
  compact.append(copy)
  return copy
})

const pagination = one('.project-dots', deck.parentElement)
const dots = stack.map(() => pagination.appendChild(document.createElement('span')))

function selectProject(index) {
  for (const [i,card] of stack.entries()) {
    const next = ((i - index) % stack.length + stack.length) % stack.length
    dots[i].classList.toggle('current', next === 0)
    if (+card.dataset.slot === next) continue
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
    anchor.lastElementChild.replaceWith((next ? figma : prompts[i]).cloneNode(true))
  }
}

const glow = one('.project-glow')
const lights = stack.map(card => {
  const image = new Image()
  image.alt = ''
  image.src = one('img', card).src
  glow.append(image)
  return image
})

function blendCovers(value) {
  const current = Math.floor(value)
  const fraction = value - current
  const first = ((current % lights.length) + lights.length) % lights.length
  const second = (first + 1) % lights.length
  lights.forEach((light, index) => {
    light.style.opacity = index === first ? 1 - fraction : index === second ? fraction : 0
  })
}

const automaticInterval = 4200
const pixelsPerProject = 90
const timerLine = one('.project-time', deck.parentElement)
let visibleTime = 0
let previousFrame = 0
document.addEventListener('visibilitychange', () => { previousFrame = 0 })
let gestureAxis = null
let origin = 0
let position = 0
drawDeck(0)
let glide = null
let lastMove = 0
let releaseSpeed = 0

// A frente sobe e desaparece antes de voltar ao fundo da pilha.
function drawDeck(value) {
  position = value
  blendCovers(value)
  selectProject(Math.round(value))
  for (const [i, card] of stack.entries()) {
    let level = ((i - value) % stack.length + stack.length) % stack.length
    if (level > stack.length - 1) level -= stack.length
    card.hidden = level >= 1
    if (!card.hidden) card.style.translate = '0 ' + level * 100 + '%'

    const copy = smallCards[i]
    const depth = level - 1
    copy.hidden = depth <= -1 || depth >= 1.5
    if (copy.hidden) continue
    const distance = Math.max(0, depth)
    copy.style.translate = '0 calc(' + depth * 100 + '% + .1875em)'
    copy.style.scale = .905 - distance * .095
    copy.style.opacity = .5 * Math.pow(.5, distance) * Math.min(1, (1.5-depth)*2)
    copy.style.zIndex = stack.length - Math.floor(depth)
  }
}

function coastTo(target, duration) {
  glide = {from:position, target, start:performance.now(), duration}
}

enableDrag(deck, (dx, dy) => {
  const now = performance.now()
  if (!gestureAxis) {
    deck.dataset.interacting = ''
    timerLine.style.setProperty('--progress', 0)
    gestureAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
    origin = position
    glide = null
    releaseSpeed = 0
  }
  const distance = gestureAxis === 'x' ? dx : dy
  const value = origin - distance / pixelsPerProject
  const elapsed = now - lastMove
  if (elapsed > 0) {
    const speed = (value - position) * 1000 / elapsed
    releaseSpeed = elapsed > 100 ? 0 : .6 * speed + .4 * releaseSpeed
  }
  lastMove = now
  drawDeck(reduced.matches ? Math.round(value) : value)
}, completed => {
  gestureAxis = null
  const now = performance.now()
  const speed = completed && !reduced.matches ? releaseSpeed * Math.max(0, 1-(now-lastMove)/120) : 0
  const momentum = Math.max(-2, Math.min(2, speed * .16))
  const target = Math.round(position + momentum)
  const duration = Math.min(850, 245 + Math.abs(target-position) * 250)
  coastTo(target, duration)
})

function updateDeck(time) {
  const elapsed = previousFrame ? time - previousFrame : 0
  previousFrame = time
  if (gestureAxis || document.hidden || !deck.offsetWidth) return
  if (glide) {
    const {from,target,start,duration} = glide
    const progress = reduced.matches ? 1 : Math.min(1, Math.max(0,(time-start)/duration))
    // A velocidade é máxima na largada e chega a zero no encaixe.
    if (visibleTime === automaticInterval) timerLine.style.opacity = 1 - progress
    drawDeck(from + (target-from) * (1-(1-progress)**3))
    if (progress === 1) {
      glide = null
      visibleTime = 0
      timerLine.style.setProperty('--progress', 0)
      timerLine.style.removeProperty('opacity')
      delete deck.dataset.interacting
    }
    return
  }
  if (reduced.matches || deck.matches(':focus-within') || one('dialog[open]')) return
  visibleTime = Math.min(automaticInterval, visibleTime + elapsed)
  timerLine.style.setProperty('--progress', visibleTime / automaticInterval)
  if (visibleTime === automaticInterval) coastTo(position + 1, 740)
}

// A faixa de clientes mantém o controle contínuo de velocidade.
const strip = one('.logo-loop')
const track = strip.firstElementChild
let offset = 0, lastTime = 0, width = 0
function resizeStrip() {
  width = track.firstElementChild.getBoundingClientRect().width
  if (!width) return
  const copies = Math.max(3, Math.ceil(strip.clientWidth/width)+1)
  while (track.children.length < copies) track.append(track.lastElementChild.cloneNode(true))
}
new ResizeObserver(resizeStrip).observe(track.firstElementChild)
addEventListener('resize', resizeStrip)
resizeStrip()
function positionTrack(value) {
  if (!width) return
  offset = ((value % width) + width) % width
  track.style.transform = 'translate3d(' + -offset + 'px,0,0)'
}
let stripSpeed = null
let velocity = 0
enableDrag(strip, dx => {
  const range = Math.min(160, strip.clientWidth * .4)
  stripSpeed = -Math.sign(dx) * Math.min(1, Math.max(0, Math.abs(dx)-6) / range)
}, () => { stripSpeed = null })
function frame(time) {
  const dt = Math.min((time-lastTime)/1000,0.05)
  lastTime = time
  updateDeck(time)
  const target = stripSpeed === null ? (reduced.matches ? 0 : 40) : stripSpeed * 480
  velocity += (target - velocity) * (1 - Math.exp(-dt / .12))
  if (reduced.matches && stripSpeed === null) velocity = 0
  if (velocity) positionTrack(offset + velocity * dt)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// Players e janelas de vídeo
function start(video) {
  for (const other of all('video')) if (other !== video && !other.paused) other.pause()
  video.nextElementSibling.hidden = true
  if (!video.hasAttribute('src')) video.src = video.dataset.src
  video.controls = true
  video.focus({preventScroll:true})
  video.play().catch(() => { /* O usuário ainda pode usar os controles nativos. */ })
}
function reset(video) {
  video.pause()
  video.controls = false
  video.removeAttribute('src')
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
    dialog.showModal()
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

const reel = one('#showreel video')
const cover = reel.nextElementSibling
const original = [reel.dataset.src,reel.getAttribute('aria-label')]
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
    reel.dataset.src = original[0]
    reel.setAttribute('aria-label',original[1])
    reset(reel)
    cover.focus({preventScroll:true})
    return
  }
  const name = one('.text-sm',selected).textContent
  one('span',info).textContent = name
  reel.parentElement.after(info)
  reel.dataset.src = selected.getAttribute('href')
  reel.src = reel.dataset.src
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

