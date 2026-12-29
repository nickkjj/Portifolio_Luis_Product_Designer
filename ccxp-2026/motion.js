'use strict'

const root = document.documentElement
const select = (s, el = document) => el.querySelector(s)
const all = (s, el = document) => Array.from(el.querySelectorAll(s))
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)')
const motion = select('#motion')
const menu = select('#index')
const viewer = select('#viewer')
const stage = select('.zoom-stage')
const cards = all('main .enlarge')
const navigation = all('#index nav a')
const sections = navigation.map(a => select(a.hash))
const progress = select('.progress')
let current = 0
let observer
let active = false
let override = null
try { override = localStorage.getItem('ccxp-motion') } catch {}

function countUp(el) {
  const label = el.textContent
  const target = Number(label.replace(',', '.'))
  const precision = label.includes(',') ? 1 : 0
  const start = performance.now()
  function update(now) {
    const t = Math.min(1, Math.max(0, (now - start) / 1150))
    if (!active || t === 1) {
      el.textContent = label
      return
    }
    const value = target * (1 - (1 - t) ** 3)
    el.textContent = value.toFixed(precision).replace('.', ',')
    requestAnimationFrame(update)
  }
  requestAnimationFrame(update)
}

// Quebras entre palavras continuam fluidas. A leitura acessível mantém o título inteiro.
function splitHeading(el) {
  el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '))
  let order = 0
  const fragments = el.matches('h1') ? all('span',el) : [el]
  for (const fragment of fragments) {
    const words = fragment.textContent.trim().split(/\s+/)
    fragment.replaceChildren()
    for (const [index, word] of words.entries()) {
      const span = document.createElement('span')
      span.className = 'word'
      span.textContent = word
      span.setAttribute('aria-hidden','true')
      span.style.setProperty('--delay', (order++ * 48 + (el.matches('h1') ? 110 : 0)) + 'ms')
      if (index) fragment.append(' ')
      fragment.append(span)
    }
  }
}

function configureMotion(enabled) {
  active = enabled
  root.classList.toggle('quiet', !active)
  root.classList.toggle('motion', active)
  motion.setAttribute('aria-pressed', String(active))
  if (!active) {
    observer?.disconnect()
    all('.waiting').forEach(el => el.classList.remove('waiting'))
  } else if ('IntersectionObserver' in window) {
    observer?.disconnect()
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target
        observer.unobserve(el)
        el.classList.remove('waiting')
        el.classList.add('seen')
        all('[data-counter]',el).forEach(countUp)
      }
    }, {rootMargin: '0px 0px -3% 0px'})
    for (const el of all('main h1,main h2,[data-fade],[data-rise],[data-chart]')) {
      if (el.classList.contains('seen') || el.getBoundingClientRect().bottom < 0) continue
      if (el.matches('h1,h2') && !el.querySelector('.word')) splitHeading(el)
      const siblings = all(':scope > [data-rise], :scope > [data-fade], :scope > [data-chart]',el.parentElement)
      const delay = Math.max(0,siblings.indexOf(el)) * 95
      el.style.setProperty('--delay', (el.matches('.intro') ? 420 : delay) + 'ms')
      el.classList.add('waiting')
      observer.observe(el)
    }
  }
}
motion.addEventListener('click', () => {
  override = active ? 'off' : 'on'
  try { localStorage.setItem('ccxp-motion', override) } catch {}
  configureMotion(!active)
})
prefersReduced.addEventListener('change', () => {
  override = null
  try { localStorage.removeItem('ccxp-motion') } catch {}
  configureMotion(!prefersReduced.matches)
})

function show(dialog) {
  dialog.classList.remove('leaving')
  dialog.showModal()
  select('button.close', dialog).focus({preventScroll:true})
}
function hide(dialog, after) {
  if (!dialog.open || dialog.classList.contains('leaving')) return
  const finish = () => {
    dialog.close()
    dialog.classList.remove('leaving')
    after?.()
  }
  if (!active) return finish()
  dialog.classList.add('leaving')
  setTimeout(finish, 170)
}
const film = select('#film')
const video = select('video',film)
const playFilm = select('#play-film')
playFilm.addEventListener('click', event => {
  if (!film.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  video.src = playFilm.href
  show(film)
  video.play().catch(() => { if (film.open) video.focus() })
})
film.addEventListener('close', () => {
  video.pause()
  video.removeAttribute('src')
  video.load()
})
for (const dialog of [viewer, menu, film]) {
  select('.close', dialog).onclick = () => hide(dialog)
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    hide(dialog)
  })
  dialog.onclick = event => {
    if (event.target === stage || event.target === dialog) hide(dialog)
  }
}
select('#open-index').onclick = () => show(menu)
for (const a of navigation) {
  a.addEventListener('click', event => {
    event.preventDefault()
    hide(menu, () => {
      const section = select(a.hash)
      section.tabIndex = -1
      section.focus({preventScroll:true})
      section.scrollIntoView({behavior:active?'smooth':'instant'})
      try { history.replaceState(null, '', a.hash) } catch {}
    })
  })
}
let scheduled = false
function navigate() {
  scheduled = false
  const bottom = root.scrollHeight - innerHeight
  const ratio = Math.max(0, Math.min(1, scrollY / Math.max(1,bottom)))
  progress.style.transform = 'scaleX(' + ratio + ')'
  let index = 0
  sections.forEach((el,i) => { if (el.getBoundingClientRect().top < innerHeight * .35) index = i })
  if (ratio >= .999) index = sections.length - 1
  if (!navigation[index].hasAttribute('aria-current')) {
    navigation.forEach(a => a.removeAttribute('aria-current'))
    navigation[index].setAttribute('aria-current','location')
  }
}
function schedule() {
  if (!scheduled) requestAnimationFrame(navigate)
  scheduled = true
}
addEventListener('scroll', schedule, {passive:true})
addEventListener('resize', schedule)
addEventListener('pageshow', schedule)

// A sinopse alterna os dois estados do componente Sobre do protótipo.
function makeSynopsis(photo, expanded = false) {
  const frame = document.createElement('div')
  frame.className = 'synopsis'
  photo.before(frame)
  frame.append(photo)
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'syn-text'
  button.innerHTML = '<span class="copy">Saia do Vault e atravesse o deserto de Mojave até a lendária Strip. No caminho, faça o checkpoint no Dinky, o T-Rex, tire sua selfie de sobrevivente e encare os desafios para descobrir o paradeiro de Hank MacLean.<span>Na Strip, grupos de até 10 pessoas têm 7 minutos para explorar o cassino, testar a sorte nas máquinas, tirar fotos exclusivas e ganhar um prêmio colecionável, antes que o contador zere.</span></span><span class="more"></span>'
  function toggle(open) {
    button.setAttribute('aria-expanded', String(open))
    select('.more', button).textContent = open ? 'Recolher sinopse −' : 'Ler sinopse +'
    select('.copy',button).setAttribute('aria-hidden',String(!open))
    schedule()
  }
  button.onclick = () => toggle(button.getAttribute('aria-expanded') !== 'true')
  toggle(expanded)
  const bottom = document.createElement('div')
  bottom.className = 'syn-bottom'
  bottom.setAttribute('aria-hidden','true')
  bottom.append(select('img',photo).cloneNode())
  frame.append(button,bottom)
  return frame
}

function showScreen(index) {
  current = (index + cards.length) % cards.length
  const card = cards[current]
  const img = select('img',card).cloneNode()
  img.loading = 'eager'
  stage.replaceChildren()
  if (card.closest('.synopsis')) {
    const fragment = document.createElement('div')
    fragment.className = 'enlarge'
    fragment.append(img)
    stage.append(fragment)
    makeSynopsis(fragment, select('.syn-text', card.parentElement).ariaExpanded === 'true')
  } else {
    stage.append(img)
    img.tabIndex = 0
    img.setAttribute('role','button')
    img.setAttribute('aria-label','Alternar zoom. ' + img.alt)
    img.onclick = () => img.classList.toggle('zoomed')
    img.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        img.click()
      }
    }
  }
  const caption = select('figcaption',card.closest('figure'))
  select('header span',viewer).textContent = Array.from(caption.childNodes, node => node.textContent.trim()).filter(Boolean).join(' · ')
  select('.viewer-controls span',viewer).textContent = (current + 1) + ' / ' + cards.length
  stage.scrollTo({left:0,top:0,behavior:'instant'})
}
cards.forEach((card,i) => {
  if (select('img',card).getAttribute('src') === 'assets/fallout-26.png') makeSynopsis(card)
  card.onclick = () => { showScreen(i); show(viewer) }
})
select('#next').onclick = () => showScreen(current + 1)
select('#prev').onclick = () => showScreen(current - 1)
viewer.onkeydown = e => {
  if (e.key === 'ArrowRight') showScreen(current + 1)
  if (e.key === 'ArrowLeft') showScreen(current - 1)
}
viewer.onclose = () => stage.replaceChildren()
configureMotion(override ? override === 'on' : !prefersReduced.matches)
navigate()
