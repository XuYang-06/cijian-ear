'use strict'
const $ = (id) => document.getElementById(id)
const live = document.documentElement.dataset.board === 'on',
  embedded = !!window.cijian?.relay
const publicSite = 'https://cijian.alkalicatfish6.chatgpt.site/'
const groupURL = 'https://qm.qq.com/q/C8QWtqv77'
const via = new URLSearchParams(location.search).get('via')
const origin = [
  'weekly',
  'indie',
  'github',
  'friend',
  'qq',
  'video',
  'agent',
  'room',
  'card',
  'gallery',
].includes(via)
  ? via
  : 'direct'
const sent = new Set()
function eventOnce(action) {
  if (!live || embedded || sent.has(action) || navigator.webdriver || document.hidden) return
  sent.add(action)
  try {
    const id = 'cj_ear/' + origin + '/' + action
    if (sessionStorage.getItem(id)) return
    sessionStorage.setItem(id, '1')
  } catch {}
  fetch('/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ via: origin, action }),
    keepalive: true,
  }).catch(() => {})
}
// Encode 10 octal digits as 30 bits, with a small check to catch typing errors.
function valid(v) {
  return typeof v === 'string' && /^[1-8]{10}$/.test(v) && v[Number(v[8]) - 1] !== v[9]
}
function check(n) {
  return ((n ^ (n >>> 6) ^ (n >>> 13) ^ (n >>> 21)) & 31).toString(36)
}
function pack(tune) {
  const n = parseInt([...tune].map((x) => x - 1).join(''), 8) ^ 0x2c15a8d1
  return 'm' + n.toString(36) + check(n)
}
function unpack(code) {
  if (!/^m[\da-z]{2,7}$/.test(code)) return
  const n = parseInt(code.slice(1, -1), 36)
  if (n > 0x3fffffff || code.at(-1) !== check(n)) return
  const raw = [...(n ^ 0x2c15a8d1).toString(8).padStart(10, '0')].map((x) => Number(x) + 1).join('')
  return valid(raw) ? raw : undefined
}
const songNames = [
  '海风绕了一圈',
  '给一盏晚灯',
  '下雨也去看海',
  '晚班车要开了',
  '今天的小确幸',
  '写给明天的我',
]
const demos = ['1235653258', '6532132126', '1356568354', '1165323134', '3453652175', '1353232154']
const pitches = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', '高音 Do'],
  hz = [293.66, 329.63, 369.99, 392, 440, 493.88, 554.37, 587.33]
const day = Math.floor((Date.now() + 28800000) / 86400000)
const rand = (n) => Math.floor(Math.random() * n)
const bells = Array.from({ length: 8 }, (_, i) => {
  const node = document.createElement('button')
  node.className = 'bell'
  node.innerHTML = '<span class="glass"></span><span class="badge">' + (i + 1) + '</span>'
  node.onclick = () => choose(i)
  $('bells').appendChild(node)
  return node
})
let audio,
  channel,
  timers = [],
  busy = false,
  allowed = false,
  won = false,
  editing = false,
  wrong = new Set(),
  slow = false,
  original,
  notes,
  answer,
  alt,
  source = null,
  prior,
  playedA = false,
  playedB = false
const msg = (t) => ($('status').textContent = t)
function halt() {
  timers.forEach(clearTimeout)
  timers = []
  busy = false
  if (channel) {
    const t = audio.currentTime
    channel.gain.cancelScheduledValues(t)
    channel.gain.setTargetAtTime(0, t, 0.01)
    channel = null
  }
  $('play').lastElementChild.textContent = '连听两遍'
  $('test').textContent = '试听'
  document.querySelectorAll('.is-playing,.hit').forEach((e) => e.classList.remove('is-playing', 'hit'))
}
async function wake() {
  const C = window.AudioContext || window.webkitAudioContext
  if (!C) throw Error('unsupported')
  if (!audio) audio = new C()
  if (audio.state !== 'running') await audio.resume()
  if (audio.state !== 'running') throw Error('silent')
}
function ring(context, to, n, time, length = 0.8) {
  for (const [factor, volume, duration] of [
    [1, 0.154, length],
    [2.006, 0.042, length * 0.56],
    [3.01, 0.021, length * 0.23],
    [4.14, 0.012, 0.105],
  ]) {
    const osc = context.createOscillator(),
      amp = context.createGain()
    osc.frequency.setValueAtTime(hz[n - 1] * factor, time)
    amp.gain.setValueAtTime(0.00001, time)
    amp.gain.linearRampToValueAtTime(volume, time + 0.009)
    amp.gain.exponentialRampToValueAtTime(0.00001, time + duration)
    osc.connect(amp)
    amp.connect(to)
    osc.start(time)
    osc.stop(time + duration + 0.012)
  }
}
function sway(i) {
  const el = bells[i]
  el.classList.add('hit')
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el.animate(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(5deg)' },
        { transform: 'rotate(-3deg)' },
        { transform: 'rotate(1deg)' },
        { transform: 'rotate(0)' },
      ],
      { duration: 480 },
    )
}
async function play(which = 'ab') {
  if (busy) {
    halt()
    msg(allowed ? '点一个编号，猜猜看' : '已停下，点播放再听')
    return
  }
  const heard = which === 'diff'
  busy = true
  try {
    await wake()
  } catch {
    busy = false
    msg('请检查设备声音，或换一个浏览器。')
    return
  }
  if (!busy) return
  eventOnce('play')
  const out = audio.createGain()
  channel = out
  out.connect(audio.destination)
  const step = slow ? 0.62 : 0.395,
    start = audio.currentTime + 0.065
  const later = (t, fn) => timers.push(setTimeout(fn, Math.max(0, (t - audio.currentTime) * 1000)))
  const part = (b, offset) => {
    let t = start + offset
    const key = b ? 'compare' : 'replay'
    later(t, () => {
      $('compare').classList.toggle('is-playing', b)
      $('replay').classList.toggle('is-playing', !b)
      msg(b ? 'B  ·  回信' : 'A  ·  原曲')
    })
    const indices = heard ? [answer] : [0, 1, 2, 3, 4, 5, 6, 7]
    indices.forEach((i, j) => {
      const pitch = b && i === answer ? alt : notes[i]
      const at = t + j * step
      ring(audio, out, pitch, at, 0.87)
      later(at, () => sway(i))
      later(at + step * 0.88, () => bells[i].classList.remove('hit'))
    })
    later(t + indices.length * step, () => {
      if (!editing && !heard) {
        if (b) playedB = true
        else playedA = true
        allowed = playedA && playedB
      }
      $(key).classList.remove('is-playing')
      if (which === 'ab' && !b) msg('准备听回信…')
    })
  }
  $('play').classList.add('is-playing')
  $('play').lastElementChild.textContent = '停止'
  $('test').textContent = '停止'
  const interval = heard ? 1 : 8 * step + 0.55
  if (which !== 'b') part(false, 0)
  if (which !== 'a') part(true, which === 'ab' || heard ? interval : 0)
  const finishAt = start + (which === 'ab' || heard ? interval : 0) + (heard ? 1 : 8 * step + 0.22)
  later(finishAt, () => {
    halt()
    if (editing) msg('点任意风铃，改写原曲')
    else if (won)
      msg('第 ' + (answer + 1) + ' 拍   ·   ' + pitches[notes[answer] - 1] + ' 变成 ' + pitches[alt - 1])
    else msg(allowed ? '哪一拍不一样？点一下风铃' : playedA ? '再听一次 B，再选风铃' : '还要听一遍 A 哦')
  })
}
function tune() {
  return notes.join('') + (answer + 1) + alt
}
function loadTune(v, label = '八拍挑战', id = null) {
  halt()
  if (!valid(v)) return
  custom = false
  original = v
  notes = [...v.slice(0, 8)].map(Number)
  answer = Number(v[8]) - 1
  alt = Number(v[9])
  source = id
  won = allowed = editing = playedA = playedB = false
  wrong.clear()
  $('subtitle').textContent = label
  $('headline').textContent = '哪一拍被偷换了？'
  $('hint').textContent = '听两遍风铃。第二遍只改了一个音，点出它的位置。'
  $('entry').hidden = embedded
  $('listen').hidden = $('tools').hidden = false
  $('win').hidden = $('editing').hidden = true
  $('skip').hidden = $('help').hidden = $('quickshare').hidden = false
  $('scoreCard').textContent = ''
  bells.forEach((el, i) => {
    el.className = 'bell'
    el.setAttribute('aria-label', '第 ' + (i + 1) + ' 拍')
  })
  msg('准备好了就点播放')
  document.querySelector('.postbtn').textContent = !live
    ? '去此间，和大家接力'
    : id
      ? '改一拍，回给这位作者'
      : '改一拍，留在广场'
  if (embedded) Promise.resolve(window.cijian.relay.clear()).catch(() => {})
}
function choose(i) {
  if (editing) {
    halt()
    notes[i] = (notes[i] % 8) + 1
    syncEditor()
    wake()
      .then(() => {
        ring(audio, audio.destination, notes[i], audio.currentTime)
        sway(i)
        setTimeout(() => bells[i].classList.remove('hit'), 300)
      })
      .catch(() => msg('请检查设备声音'))
    return
  }
  if (won || busy) return
  if (!allowed) {
    msg('先把 A 和 B 听完，再猜一拍')
    return
  }
  if (i !== answer) {
    wrong.add(i)
    bells[i].classList.add('wrong')
    msg(wrong.size >= 2 ? '再试试，变化在' + (answer < 4 ? '前' : '后') + '四拍' : '这里两次一样。再听听？')
    return
  }
  won = true
  eventOnce('solved')
  bells[i].classList.add('won')
  $('headline').textContent = wrong.size ? '找到了，第 ' + (i + 1) + ' 拍！' : '一耳朵就听出来了！'
  $('hint').textContent =
    '第 ' +
    (i + 1) +
    ' 拍从 ' +
    pitches[notes[i] - 1] +
    ' 变成了 ' +
    pitches[alt - 1] +
    '。现在，换你来出题。'
  $('listen').hidden = $('help').hidden = $('skip').hidden = $('quickshare').hidden = true
  $('win').hidden = false
  msg('第 ' + (i + 1) + ' 拍  ·  ' + (notes[i] < alt ? '变高了' : '变低了'))
  sway(i)
  wake()
    .then(() => {
      ;[1, 3, 5, 8].forEach((n, k) => ring(audio, audio.destination, n, audio.currentTime + 0.105 * k))
    })
    .catch(() => {})
}
function setOptions(node, names) {
  node.replaceChildren(...names.map((s, i) => new Option(s, String(i + 1))))
}
setOptions(
  $('pos'),
  pitches.map((_, i) => String(i + 1)),
)
setOptions($('pitch'), pitches)
setOptions($('caption'), songNames)
function syncEditor() {
  if (notes[answer] === alt) alt = (alt % 8) + 1
  $('pos').value = String(answer + 1)
  $('pitch').value = String(alt)
  ;[...$('pitch').options].forEach((option, i) => (option.disabled = notes[answer] === i + 1))
  $('scoreCard').textContent = '原曲  ' + notes.join('  ')
  bells.forEach((b, i) => {
    b.className = 'bell' + (i === answer ? ' marked' : '')
    b.setAttribute('aria-label', '调整第 ' + (i + 1) + ' 拍，当前 ' + pitches[notes[i] - 1])
  })
}
function compose() {
  halt()
  prior = { song: original, label: $('subtitle').textContent, source, custom }
  editing = true
  $('editing').hidden = false
  $('win').hidden = $('tools').hidden = $('listen').hidden = $('entry').hidden = true
  $('headline').textContent = '你的八拍回信'
  $('hint').textContent = '点风铃可以改原曲。选一个位置，给回信换个音。'
  msg('蓝色编号是你要换的那一拍')
  answer = (answer + 1 + rand(7)) % 8
  alt = ((notes[answer] + rand(6) + 1) % 8) + 1
  syncEditor()
}
$('pos').onchange = () => {
  halt()
  answer = Number($('pos').value) - 1
  syncEditor()
}
$('pitch').onchange = () => {
  halt()
  alt = Number($('pitch').value)
  syncEditor()
}
$('cancel').onclick = () => {
  loadTune(prior.song, prior.label, prior.source)
  custom = prior.custom
  if (custom) document.querySelector('.postbtn').textContent = '把我的题留在广场'
}
$('finish').onclick = () => {
  const v = tune()
  if (v === prior.song) {
    msg('旋律还没变，换一个位置试试。')
    return
  }
  loadTune(v, '我的回信', prior.source)
  custom = true
  eventOnce('mix')
  if (embedded) {
    window.cijian.relay
      .offer({ label: '八拍风铃 · 猜猜哪拍变了', params: { tune: v } })
      .then(() => msg('已备好，用作品栏里的接力发出去'))
      .catch(() => msg('暂时不能接力，请再试一次'))
  } else {
    document.querySelector('.postbtn').textContent = live ? '把我的题留在广场' : '带着这段去此间'
    msg('出好题了，可以发给朋友听了')
    markHash()
  }
}
$('play').onclick = () => play()
$('replay').onclick = () => play('a')
$('compare').onclick = () => play('b')
$('test').onclick = () => play()
$('speed').onclick = () => {
  halt()
  slow = !slow
  $('speed').setAttribute('aria-pressed', String(slow))
  $('speed').textContent = slow ? '慢放中' : '慢放'
  msg(slow ? '已放慢速度' : '已恢复原速')
}
$('hear').onclick = () => play('diff')
function markHash() {
  if (!embedded && location.protocol !== 'file:')
    history.replaceState(null, '', location.pathname + location.search + '#' + pack(tune()))
}
function another() {
  let v
  do {
    const initial = demos[rand(demos.length)]
    const i = rand(8),
      p = ((Number(initial[i]) + rand(7)) % 8) + 1
    v = initial.slice(0, 8) + (i + 1) + p
  } while (v === original)
  loadTune(v)
  markHash()
}
document.addEventListener('keydown', (e) => {
  if (
    !e.repeat &&
    !e.altKey &&
    !e.metaKey &&
    !e.ctrlKey &&
    !$('modal').open &&
    e.target.tagName !== 'SELECT' &&
    /^[1-8]$/.test(e.key)
  )
    choose(Number(e.key) - 1)
})
const sections = ['join', 'sharing', 'posting', 'window', 'info']
function openSection(id) {
  halt()
  for (const s of sections) $(s).hidden = s !== id
  if (!$('modal').open) $('modal').showModal()
  if (id === 'window') drawCoast()
}
$('modal').addEventListener('click', (e) => {
  if (e.target === $('modal')) {
    const r = e.target.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      $('modal').close()
  }
})
const shareURL = (via) =>
  (live ? publicSite : 'https://xuyang-06.github.io/cijian-ear/') + '?via=' + via + '#' + pack(tune())
function send() {
  if (embedded) {
    msg('点「自己出题」，改好后用作品栏接力')
    return
  }
  openSection('sharing')
  $('card').src = $('save').href = shareCard(shareURL('card'))
  $('manual').hidden = true
  $('permalink').value = shareURL('friend')
  $('copied').textContent = '也可以长按图片保存。'
  $('native').hidden = !navigator.share
}
$('copy').onclick = async () => {
  const link = shareURL('friend')
  try {
    await navigator.clipboard.writeText(link)
    $('copied').textContent = '已复制，发给朋友试试。'
    eventOnce('share')
  } catch {
    $('manual').hidden = false
    $('permalink').select()
    $('copied').textContent = '浏览器不允许自动复制，请手动复制。'
  }
}
$('native').onclick = async () => {
  try {
    await navigator.share({
      title: '此间 · 偷换一个音',
      text: '八拍风铃，有一拍被我偷偷换掉了。你能听出来吗？',
      url: shareURL('friend'),
    })
    eventOnce('share')
  } catch (e) {
    if (e.name !== 'AbortError') $('copied').textContent = '可以复制链接或保存题卡。'
  }
}
$('save').onclick = () => eventOnce('share')
$('privacy').onclick = () => openSection('info')
$('group').href = groupURL
$('group').onclick = () => eventOnce('join')
let breeze,
  volume,
  seconds = 1500,
  until = 0,
  timerId,
  sessionLength = 1500
function timeString(s) {
  return [Math.floor(s / 60), s % 60].map((i) => String(i).padStart(2, '0')).join(':')
}
function paintTimer() {
  $('timer').textContent = timeString(seconds)
  $('study').textContent = until ? '正在听海 · ' + timeString(seconds) : '去听海'
  $('tide').textContent = until ? '暂停' : seconds < sessionLength && seconds > 0 ? '继续听海' : '开始听海'
  $('duration').textContent = sessionLength === 1500 ? '换成 5 分钟' : '换成 25 分钟'
  $('duration').disabled = !!until
}
function quiet() {
  clearInterval(timerId)
  if (breeze) {
    volume.gain.cancelScheduledValues(audio.currentTime)
    volume.gain.setTargetAtTime(0, audio.currentTime, 0.09)
    breeze.stop(audio.currentTime + 0.45)
    breeze = null
  }
  until = 0
  paintTimer()
}
$('duration').onclick = () => {
  sessionLength = sessionLength === 1500 ? 300 : 1500
  seconds = sessionLength
  paintTimer()
}
$('reset').onclick = () => {
  seconds = sessionLength
  quiet()
}
$('tide').onclick = async () => {
  if (until) {
    quiet()
    return
  }
  try {
    await wake()
  } catch {
    $('timer').textContent = '无法播放'
    return
  }
  if (until) return
  if (!seconds) seconds = sessionLength
  const rate = audio.sampleRate,
    buf = audio.createBuffer(2, rate * 12, rate)
  for (let k = 0; k < 2; k++) {
    let sum = 0,
      dst = buf.getChannelData(k)
    for (let i = 0; i < dst.length; i++) {
      sum = 0.954 * sum + 0.09 * (Math.random() * 2 - 1)
      const phase = (2 * Math.PI * i) / dst.length
      dst[i] =
        sum *
        (0.43 + 0.23 * Math.sin(2 * phase) + 0.1 * Math.cos(phase + 1.6 + k * 0.18)) *
        Math.min(1, i / 1500, (dst.length - i) / 1500)
    }
  }
  volume = audio.createGain()
  breeze = audio.createBufferSource()
  breeze.buffer = buf
  breeze.loop = true
  breeze.connect(volume)
  volume.connect(audio.destination)
  const t = audio.currentTime
  volume.gain.setValueAtTime(0, t)
  volume.gain.linearRampToValueAtTime(0.48, t + Math.min(seconds / 4, 1))
  volume.gain.setValueAtTime(0.48, t + Math.max(seconds / 2, seconds - 3))
  volume.gain.linearRampToValueAtTime(0, t + seconds)
  breeze.start()
  breeze.stop(t + seconds + 0.1)
  until = Date.now() + seconds * 1000
  paintTimer()
  timerId = setInterval(() => {
    seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000))
    if (seconds === 0) quiet()
    else paintTimer()
  }, 300)
}
const staff = demos.map((tune, i) => ({ tune, caption: i, example: true }))
let rows = [],
  offset = 0
function renderBoard() {
  const batch = rows.slice(offset, offset + 3)
  const mails = batch.map((entry) => {
    const el = document.createElement('button')
    el.className = 'mail'
    const title = document.createElement('b')
    title.textContent = songNames[entry.caption]
    const by = document.createElement('small')
    by.textContent = entry.example
      ? '开场曲 · 此间出题'
      : (entry.agent ? '智能体' : '访客') + ' · #' + entry.id + (entry.source ? ' 回给 #' + entry.source : '')
    const bars = [...entry.tune.slice(0, 8)]
      .map((q, i) => `<rect x="${i * 24 + 4}" y="${39 - q * 4}" width="15" height="${q * 4 + 2}" rx="6" />`)
      .join('')
    el.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 192 44" preserveAspectRatio="none" fill="currentColor" opacity=".72">' +
      bars +
      '</svg>'
    el.prepend(title)
    el.append(by)
    el.onclick = () => {
      loadTune(entry.tune, entry.example ? '此间出题' : '广场来信 #' + entry.id, entry.id)
      markHash()
      $('playground').scrollIntoView({ block: 'start' })
      msg('收到来信，点播放听听看')
    }
    return el
  })
  $('list').replaceChildren(...mails)
}
async function fetchBoard(reset = true) {
  if (embedded) return
  if (reset) offset = 0
  if (live) {
    $('update').disabled = true
    try {
      const r = await fetch('/api/scores', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
      const v = await r.json()
      if (!r.ok || !Array.isArray(v.scores)) throw Error()
      const all = v.scores.filter(
        (row) => valid(row.tune) && songNames[row.caption] && Number.isSafeInteger(row.id),
      )
      rows = [...all, ...staff.filter((s) => !all.some((it) => it.tune === s.tune))]
      $('boardState').textContent = all.length
        ? '展示最新的广场来信和开场曲。你也可以给它们写回信。'
        : '这里有六首开场曲。来当第一个寄回信的人吧。'
      $('online').hidden = true
    } catch {
      rows = staff
      $('boardState').textContent = '暂时没连上广场，先听听这六首开场曲。'
    } finally {
      $('update').disabled = false
    }
  } else {
    rows = staff
    $('boardState').textContent = '这里是六首开场曲。到此间广场出题，和来访的人互相写回信。'
    $('online').href = publicSite + '?via=github#square'
    $('entry').hidden = false
    const link = document.querySelector('.postbtn')
    link.textContent = '去此间，和大家接力'
    link.onclick = () => location.assign(publicSite + '?via=github#' + pack(tune()))
  }
  if (offset >= rows.length) offset = 0
  renderBoard()
}
$('update').onclick = () => {
  offset += 3
  fetchBoard(false)
}
function post() {
  if (!live) {
    location.assign(publicSite + '?via=github#' + pack(tune()))
    return
  }
  if (!custom) {
    compose()
    return
  }
  $('receipt').textContent = ''
  $('postingTip').textContent =
    (source ? '公开回复 #' + source + '，' : '') +
    '公开旋律和一个固定标签，大家都能接着改。请确认愿意匿名公开，发布后无法自行撤回。'
  $('publish').disabled = false
  openSection('posting')
}
$('publish').onclick = async () => {
  $('publish').disabled = true
  try {
    const currentTune = tune()
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tune: tune(), source, caption: Number($('caption').value) - 1 }),
    })
    const rec = await res.json()
    if (tune() !== currentTune) {
      fetchBoard()
      return
    }
    if (!res.ok) {
      $('receipt').textContent = rec.error || '稍后再试'
      $('publish').disabled = false
      return
    }
    $('receipt').textContent =
      (rec.existing ? '这道题已经在广场了，编号 #' : '寄到了！你的作品编号是 #') + rec.id
    if (!rec.existing) eventOnce('publish')
    source = rec.id
    custom = false
    document.querySelector('.postbtn').textContent = '再写一封回信'
    fetchBoard()
  } catch {
    $('publish').disabled = false
    $('receipt').textContent = '还不能确认结果，可以再试一次。同一道题只收一次。'
  }
}
document.querySelectorAll('[data-do]').forEach(
  (el) =>
    (el.onclick = () => {
      const actions = {
        focus: () => openSection('window'),
        join: () => {
          $('groupQR').innerHTML = qrImg(groupURL)
          openSection('join')
        },
        next: another,
        edit: compose,
        share: send,
        post,
        hint: () =>
          msg(
            allowed
              ? '变化在' + (answer < 4 ? '前' : '后') + '四拍。试试慢放。'
              : '点「连听两遍」，跟着风铃数到八。',
          ),
      }
      actions[el.dataset.do]()
    }),
)
if (embedded) {
  document.body.classList.add('embedded')
  $('win').querySelector('[data-do="share"]').hidden = true
}
if (!live)
  $('metrics').textContent =
    '声音、计时、出题和生成题卡都在浏览器完成。此版本不使用麦克风，也不会把乐谱自动传到服务器。'
function initial() {
  const seed = embedded ? window.cijian.relay.start?.tune : unpack(location.hash.slice(1))
  const incoming = valid(seed)
  loadTune(incoming ? seed : demos[day % demos.length], incoming ? '朋友的来信' : '今日挑战')
  if (incoming && live && origin === 'github') {
    custom = true
    document.querySelector('.postbtn').textContent = '把这题留在广场'
  }
  if (location.hash.startsWith('#m') && !incoming) msg('链接不完整，先听今日挑战')
}
let custom = false
initial()
drawCoast()
fetchBoard()
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#m')) initial()
})
new ResizeObserver(() => drawCoast()).observe($('stage'))
