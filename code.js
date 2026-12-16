/* Byte mode QR, version 5, level L, fixed mask 0. One block, 108+26 codewords. */
function qrGrid(text) {
  const N = 37,
    m = Array.from({ length: N }, () => Array(N).fill(-1))
  const bytes = Array.from(new TextEncoder().encode(text))
  if (bytes.length > 106) throw new RangeError('Link too long')
  const b = [],
    push = (v, n) => {
      while (n--) b.push((v >> n) & 1)
    }
  push(4, 4)
  push(bytes.length, 8)
  bytes.forEach((v) => push(v, 8))
  push(0, 4)
  const words = []
  while (b.length) words.push(b.splice(0, 8).reduce((s, v) => s * 2 + v, 0))
  for (let i = 0; words.length < 108; i++) words.push(i % 2 ? 17 : 236)
  function mul(a, b) {
    let v = 0
    while (b) {
      if (b & 1) v ^= a
      a <<= 1
      if (a & 256) a ^= 285
      b >>= 1
    }
    return v
  }
  let g = [1]
  for (let i = 0, x = 1; i < 26; i++, x = mul(x, 2)) {
    const r = g.concat(0)
    for (let k = 0; k < g.length; k++) r[k + 1] ^= mul(g[k], x)
    g = r
  }
  const ecc = Array(26).fill(0)
  for (const n of words) {
    const t = ecc.shift() ^ n
    ecc.push(0)
    for (let j = 0; j < 26; j++) ecc[j] ^= mul(t, g[j + 1])
  }
  words.concat(ecc).forEach((v) => push(v, 8))
  function sq(x, y, size) {
    for (let j = -size; j <= size; j++)
      for (let i = -size; i <= size; i++) {
        if (!m[y + j] || x + i < 0 || x + i >= N) continue
        const d = Math.max(Math.abs(i), Math.abs(j))
        m[y + j][x + i] = Number(size === 4 ? d === 3 || d <= 1 : d !== 1)
      }
  }
  sq(3, 3, 4)
  sq(N - 4, 3, 4)
  sq(3, N - 4, 4)
  sq(30, 30, 2)
  for (let j = 8; j < N - 8; j++) m[6][j] = m[j][6] = 1 - (j % 2)
  const fmt = (i) => (0x77c4 >> i) & 1
  for (let i = 0; i <= 5; i++) m[i][8] = fmt(i)
  m[7][8] = fmt(6)
  m[8][8] = fmt(7)
  m[8][7] = fmt(8)
  for (let i = 9; i < 15; i++) m[8][14 - i] = fmt(i)
  for (let i = 0; i < 8; i++) m[8][N - 1 - i] = fmt(i)
  for (let i = 8; i < 15; i++) m[N - 15 + i][8] = fmt(i)
  m[N - 8][8] = 1
  let k = 0,
    up = true
  for (let x = N - 1; x > 0; x -= 2) {
    if (x === 6) x--
    for (let i = 0; i < N; i++) {
      const y = up ? N - 1 - i : i
      for (let j = x; j > x - 2; j--) if (m[y][j] === -1) m[y][j] = (b[k++] || 0) ^ Number((y + j) % 2 === 0)
    }
    up = !up
  }
  return m
}
function qrImg(url) {
  const grid = qrGrid(url),
    pixels = grid
      .flatMap((row, y) => row.map((v, x) => (v ? 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z' : '')))
      .join('')
  return (
    '<svg viewBox="0 0 45 45" shape-rendering="crispEdges" role="img" aria-label="用 QQ 扫码加入共创群"><path fill="#fff" d="M0 0h45v45H0z"/><path fill="#0f2844" d="' +
    pixels +
    '"/></svg>'
  )
}
function shareCard(url) {
  const c = document.createElement('canvas')
  c.width = 960
  c.height = 1110
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#fffbef'
  ctx.fillRect(0, 0, 960, 1110)
  function text(label, x, y, size, weight, ink, serif = false) {
    ctx.fillStyle = ink
    ctx.font = weight + ' ' + size + 'px ' + (serif ? '"Songti SC",STSong,serif' : 'system-ui,sans-serif')
    ctx.fillText(label, x, y)
  }
  const ink = '#123959'
  text('此间   /   八拍风铃', 55, 87, 37, 650, '#ba4226')
  text('我悄悄换了一个音。', 48, 212, 81, 900, ink, true)
  const scene = document.createElement('canvas')
  scene.width = 960
  scene.height = 435
  const pen = scene.getContext('2d')
  const g = pen.createLinearGradient(0, 0, 0, 435)
  g.addColorStop(0, '#7bc9de')
  g.addColorStop(0.72, '#ffecb8')
  g.addColorStop(0.721, '#50adb3')
  g.addColorStop(1, '#115782')
  pen.fillStyle = g
  pen.fillRect(0, 0, 960, 435)
  pen.fillStyle = '#fff6cf'
  pen.beginPath()
  pen.arc(775, 250, 60, 0, 2 * Math.PI)
  pen.fill()
  for (let j = 0; j < 7; j++) {
    pen.fillStyle = '#feeac69e'
    pen.fillRect(748 + j * 2, 321 + j * 14, 94 - j * 8, 4)
  }
  paints.forEach((pair, i) => {
    const x = 94 + 110 * i,
      y = [92, 130, 83, 180, 115, 75, 142, 102][i]
    pen.fillStyle = '#29465f'
    pen.fillRect(x - 2, 0, 3, y + 97)
    pen.fillStyle = pair[1]
    pen.beginPath()
    pen.arc(x, y, 38, Math.PI, 0)
    pen.lineTo(x + 44, y + 36)
    pen.lineTo(x - 44, y + 36)
    pen.closePath()
    pen.fill()
    pen.fillStyle = '#fff5dc'
    pen.fillRect(x - 39, y + 17, 78, 6)
    pen.fillStyle = '#fff4cd'
    pen.beginPath()
    pen.arc(x, y + 101, 25, 0, Math.PI * 2)
    pen.fill()
    pen.font = 'bold 32px Georgia'
    pen.fillStyle = ink
    pen.fillText(i + 1, x - 9, y + 111)
  })
  ctx.drawImage(scene, 0, 278)
  text('你听得出第几拍吗？', 45, 866, 51, 800, ink, true)
  text('扫码听两遍，回我一首。', 48, 945, 36, 550, ink)
  text('此间，一起玩的创作社区', 50, 1046, 30, 500, '#48677c')
  ctx.fillStyle = '#fff'
  ctx.fillRect(598, 754, 315, 315)
  ctx.fillStyle = ink
  qrGrid(url).forEach((row, y) =>
    row.forEach((v, x) => {
      if (v) ctx.fillRect(626 + x * 7, 782 + y * 7, 7, 7)
    }),
  )
  return c.toDataURL('image/png')
}
