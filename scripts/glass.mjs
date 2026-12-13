// The aurora glass recipe shared by the generated SVGs (same values as assets/hero-*.svg).
export const THEMES = {
  dark: { bg: '#080d18', ink: '#f4f7ff', soft: '#d5def0', accent: '#5eb0ff', teal: '#14b8a6', edge: '#ffffff', stops: [0.5, 0.08, 0.26], fill: 0.05, mote: '#bfe3ff', sheen: 0.12, blobs: [['#0a84ff', 0.62], ['#14b8a6', 0.48], ['#3b5bdb', 0.55]] },
  light: { bg: '#eef4fd', ink: '#0b1730', soft: '#243553', accent: '#0a6fd6', teal: '#0f9d8c', edge: '#33598f', stops: [0.28, 0.1, 0.22], fill: 0.42, mote: '#0a6fd6', sheen: 0.55, blobs: [['#4ea8ff', 0.6], ['#2dd4bf', 0.52], ['#8ea2ff', 0.5]] },
}
export const FONT = "system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"

export const svg = (w, h, label, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">
<title>${label}</title>
<style>
text{font-family:${FONT}}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${body}
</svg>
`

export function card(t, w, h) {
  const [a, b, c] = t.blobs.map(([fill, opacity]) => `fill="${fill}" opacity="${opacity}"`)
  const css = `.b0{animation:d0 18s ease-in-out infinite alternate}.b1{animation:d1 22s ease-in-out infinite alternate}.b2{animation:d2 25s ease-in-out infinite alternate}
@keyframes d0{to{transform:translate(260px,40px)}}@keyframes d1{to{transform:translate(-300px,-40px)}}@keyframes d2{to{transform:translate(-220px,60px)}}
.m{opacity:0;animation:tw 6s ease-in-out infinite}@keyframes tw{0%,100%{opacity:0;transform:translateY(0)}50%{opacity:.75;transform:translateY(-18px)}}
.sheen{animation:sheen 9s ease-in-out infinite}@keyframes sheen{0%{transform:translateX(0)}45%,100%{transform:translateX(${w + 700}px)}}
.in{animation:rise 1s cubic-bezier(.2,.8,.2,1) both}@keyframes rise{from{opacity:0;transform:translateY(18px)}}`
  // Twinkling motes at fixed pseudo-random spots, so every render is identical.
  const motes = Array.from({ length: 18 }, (_, i) => `<circle class="m" cx="${40 + (i * 337) % (w - 80)}" cy="${30 + (i * 151) % (h - 60)}" r="${(1.2 + (i % 3) * 0.7).toFixed(1)}" fill="${t.mote}" style="animation-delay:-${((i * 1.3) % 6).toFixed(1)}s;animation-duration:${5 + (i % 4)}s"/>`).join('')
  const body = `<defs><filter id="blur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="55"/></filter>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="1">${t.stops.map((o, i) => `<stop offset="${i / 2}" stop-color="${t.edge}" stop-opacity="${o}"/>`).join('')}</linearGradient>
<linearGradient id="sheen"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity="${t.sheen}"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<clipPath id="card"><rect width="${w}" height="${h}" rx="28"/></clipPath></defs>
<g clip-path="url(#card)"><rect width="${w}" height="${h}" fill="${t.bg}"/>
<g filter="url(#blur)"><ellipse class="b0" cx="250" cy="${h * 0.2}" rx="230" ry="${h * 0.38}" ${a}/><ellipse class="b1" cx="700" cy="${h * 0.9}" rx="270" ry="${h * 0.36}" ${b}/><ellipse class="b2" cx="980" cy="${h * 0.2}" rx="220" ry="${h * 0.39}" ${c}/></g>
${motes}</g>
<rect x="16" y="16" width="${w - 32}" height="${h - 32}" rx="22" fill="#ffffff" fill-opacity="${t.fill}" stroke="url(#edge)" stroke-width="1.5"/>
<g clip-path="url(#card)"><g transform="skewX(-20)"><rect class="sheen" x="-400" y="0" width="220" height="${h}" fill="url(#sheen)"/></g></g>`
  return { css, body }
}
