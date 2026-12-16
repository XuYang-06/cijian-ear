// Rescale the viewBox instead of stretching the landscape or the bells.
function landscape(w, h, mini = false) {
  const r = w / h,
    y = 203,
    W = Math.round(320 * r),
    s = mini ? 1 : Math.min(1, r / 2.4)
  const pic = (d, fill) => `<path d="${d}" fill="${fill}"/>`
  const cloud = (x, y, k) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><path fill="#fffae9" opacity=".87" d="M-80 4q11-12 30-12C-45-27-31-31-19-26Q-10-53 17-51Q39-49 49-24Q69-30 77-13Q99-16 119 4L44 8Z"/><path d="M-40 5h95l-9 5h-97z" fill="#f6daba"/></g>`
  let salt = 39,
    rand = () => (salt = (salt * 16807) % 2147483647) / 2147483647
  let waves = ''
  for (let i = 0; i < 135; i++) {
    const x = rand() * W,
      y = 207 + rand() * 119,
      len = (3 + rand() * 25) * (y / 190)
    waves += `<path fill="none" stroke="${i % 3 ? '#fffadf' : '#2d7f90'}" stroke-opacity="${rand() * 0.55 + 0.12}" stroke-linecap="round" stroke-width="${1 + rand() * 1.55}" d="M${x | 0} ${y | 0}q${(len * 0.3) | 0} 2 ${len | 0} -1"/>`
  }
  let sparkle = ''
  for (let i = 0; i < 32; i++) {
    let x = W * 0.72 + (rand() - 0.5) * i * 3,
      y = 207 + i * 2.55
    sparkle += `<path d="M${x - 7} ${y}h${6 + rand() * 24}" stroke="#ffeaba" stroke-linecap="round" stroke-width="${1 + rand() * 2.8}" opacity=".8"/>`
  }
  const rocks = (x, y, dir) => `<g transform="translate(${x} ${y}) scale(${dir} 1)">
    ${pic('M0 -46Q23 -45 47 -18L70 -4Q84 2 115 4L0 5Z', '#25617b')}
    ${pic('M0 -18L23 -20 41 -6 80 1 80 9H0Z', '#104764')}
    ${pic('M0 -46Q28 -41 50 -16L23 -22 17 -16 0 -19Z', '#7a9c75')}
    </g>`
  const gull = (x, y, size) =>
    `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-24-8Q-10-9 0-1Q9-15 22-12Q6-7 1 5Q-8-4-24-8Z" fill="#245578"/></g>`
  return `<svg class="landscape" viewBox="0 0 ${W} 320" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>
 <linearGradient id="haze" x2="0" y2="1"><stop stop-color="#7eb9d8"/><stop offset=".51" stop-color="#c4e2e3"/><stop offset=".94" stop-color="#ffdea1"/></linearGradient>
 <linearGradient id="deep" x2="0" y2="1"><stop stop-color="#56b3b9"/><stop offset="1" stop-color="#125779"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#fff6b7"/><stop offset="1" stop-color="#fff9b0" stop-opacity="0"/></radialGradient>
 </defs>
 <path fill="url(#haze)" d="M0 0h${W}v212H0z"/>
 <circle cx="${W * 0.72}" cy="169" r="133" fill="url(#glow)"/>
 <circle cx="${W * 0.72}" cy="169" r="41" fill="#fff8cd"/>
 ${cloud(12, 97, 0.84)}${cloud(W * 0.32, 157, 0.58)}${cloud(W * 0.84, 120, 0.65)}${cloud(W, 69, 0.92)}${cloud(W * 0.56, 103, 0.27)}
 ${pic(`M0 201Q${W * 0.1} 120 ${W * 0.25} 179T${W * 0.45} 190L${W * 0.6} 204Q${W * 0.72} 204 ${W * 0.86} 163L${W} 140V216H0Z`, '#81a9b7')}
 ${pic(`M0 178L${W * 0.12} 161Q${W * 0.29} 198 ${W * 0.37} 202H${W * 0.65}Q${W * 0.74} 198 ${W * 0.8} 184T${W} 155V220H0Z`, '#497f98')}
 <rect y="${y}" width="100%" height="130" fill="url(#deep)"/>
 <path d="M0 203H${W}" stroke="#fff0c6" stroke-width="3"/>
 ${sparkle}${waves}
 ${rocks(0, 218, s * 1.55)}${rocks(W, 221, -s)}
 <g transform="translate(${Math.max(W * 0.052, 21)} 192) scale(${s * 0.89 + 0.17})">
 <path fill="#fff7df" d="M-16 3h32L10-76H-10Z"/>
 <path fill="#ed5839" d="M-14-18H14L12-36H-12ZM-11-53H11L10-70H-10Z"/>
 <path fill="#5b4664" opacity=".3" d="M-16 3H-4L-5-76H-10Z"/>
 <path fill="#123d5d" d="M-14-72h28v-5h-28zM-10-77v-16h20v16zM-3-10h6V2H-3ZM-2-51H2v9h-4z"/>
 <path fill="#f77332" d="M-14-93L0-104 14-93Z"/><path stroke="#1f4b63" stroke-width="2" d="M0-103v-8"/><path fill="#ffec83" d="M-7-90h14v11H-7Z"/>
 <path fill="#fff9e2" opacity=".43" d="M0-85 148-92 135-72Z"/>
 </g>
 ${gull(W * 0.1, 57, s * 0.61)}${gull(W * 0.135, 51, s * 0.36)}${gull(W * 0.89, 144, s * 0.53)}${gull(W * 0.91, 129, s * 0.34)}
 <g transform="translate(${W * 0.84} 251) scale(${s * 0.71 + 0.3})">
 <ellipse cy="3" rx="34" ry="2.2" fill="#fff8cc"/><path d="M-24 -9H27Q20 1 11 1H-14Z" fill="#a43e2b"/>
 <path d="M-3-65V-8" stroke="#604740" stroke-width="2"/>
 <path d="M-1-63L24-13H-1Z" fill="#fff9dc"/><path d="M-6-53L-26-14H-6Z" fill="#ff9c54"/><path d="M-3-66H12L-3-59Z" fill="#de4729"/>
 </g>
 ${pic(`M0 301Q${W * 0.06} 270 ${W * 0.13} 309T${W * 0.36} 337H0Z`, '#165673')}
 ${pic(`M${W} 270Q${W - 44} 294 ${W - 65} 283Q${W - 119} 286 ${W - 146} 324H${W}Z`, '#11445f')}
 </svg>`
}
const paints = [
  ['#ffe5a5', '#f99754'],
  ['#9de6e9', '#31889b'],
  ['#ffe9ca', '#e86143'],
  ['#eef5ca', '#81aca0'],
  ['#ffe4ac', '#e7a33f'],
  ['#e8ecff', '#7385bc'],
  ['#fcdfcd', '#ed8661'],
  ['#acedef', '#3b9ca6'],
]
function chime(i, w, h) {
  const [p, q] = paints[i],
    y = h * [0.23, 0.34, 0.26, 0.39, 0.32, 0.22, 0.34, 0.26][i],
    t = Math.min(0.99, w / 82)
  const tag = y + 74 * t + Math.min(64, h * 0.22)
  const id = 'ring' + i
  return {
    tag,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">
 <defs><linearGradient id="${id}" x1="0" x2=".82" y2=".7"><stop stop-color="#fffae7"/><stop offset=".4" stop-color="${p}"/><stop offset="1" stop-color="${q}"/></linearGradient></defs>
 <path d="M${w / 2} -8V${tag - 4}" stroke="#634841" stroke-width="1.55"/>
 <g transform="translate(${w / 2} ${y}) scale(${t})" stroke-linecap="round" stroke-linejoin="round">
 <circle cy="-7" r="6" fill="#f9cb72" stroke="#874930" stroke-width="1.6"/>
 <path d="M-8 0C-32 5-26 36-32 46Q-38 50-32 54Q0 66 32 54Q38 50 32 46C26 36 32 5 8 0Z" fill="url(#${id})" stroke="#345972" stroke-width="1.8"/>
 <path d="M-26 34Q-5 43 28 32L32 48Q0 58-32 48Z" fill="${q}"/>
 <path d="M-28 31Q-4 42 28 31M-31 43Q-5 53 31 43" fill="none" stroke="#fff6d8" stroke-width="2.4"/>
 <path d="M-18 24Q-17 13-10 9" fill="none" stroke="#fff" stroke-width="5.5"/>
 <ellipse cy="54" rx="32" ry="6" fill="#315267" stroke="#ffffe4" stroke-width="1.8"/>
 <path d="M0 54v17" fill="none" stroke="#64351f" stroke-width="2.2"/>
 <circle cy="67" r="6" fill="#f9b647" stroke="#9b532c" stroke-width="1.7"/>
 <path fill="#ffe888" d="M0 18 2.5 24 9 25 4 30 5 36 0 33-5 36-4 30-9 25-2.5 24Z"/>
 </g></svg>`,
  }
}
function drawCoast() {
  const stage = document.querySelector('#sky'),
    box = stage.getBoundingClientRect()
  stage.innerHTML = landscape(box.width, box.height)
  document.querySelectorAll('.bell').forEach((button, i) => {
    const { width, height } = button.getBoundingClientRect()
    if (width < 1) return
    let { tag, svg } = chime(i, width, height)
    button.style.setProperty('--tag', tag + 'px')
    button.querySelector('.glass').innerHTML = svg
  })
  for (const node of document.querySelectorAll('#miniArt,#seaView')) {
    if (node.offsetWidth) node.innerHTML = landscape(node.clientWidth, node.clientHeight, true)
  }
}
