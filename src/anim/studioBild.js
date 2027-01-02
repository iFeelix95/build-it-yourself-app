/**
 * Gartenstudio: zerlegt ein Zeichenblatt (studioPlaene*.js) in reine Zeichnung, Überschriften und Listen.
 * Die Schrittseite zeigt je Handgriff einen Ausschnitt. Listen und Prüfpunkte stehen dort als Text, nicht im Bild.
 * Schrift liegt in Gruppen mit --f: So bleibt sie auf kleinen Bildschirmen lesbar, ohne dass die Zeichnung sich ändert.
 */
const zahl = (z, n) => Number((new RegExp(` ${n}="(-?[\\d.]+)"`).exec(z) || [])[1])
const inhalt = (z) => z.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const istText = (z) => /^<text /.test(z || '')
const kreisR = (z) => (/^<circle /.test(z || '') ? zahl(z, 'r') : 0)
const weiss = (z) => / fill="(#fff|#ffffff|white)"/.test(z)
const gruppe = (x, y, teile, art = 'zs-s', m = '') => `<g class="${art}" style="transform-origin:${x}px ${y}px${m}">${teile.join('')}</g>`
const breite = (z) => inhalt(z).length * zahl(z, 'font-size') * 0.56
/** Wie weit ein Text bei Schriftgröße 1 nach links und rechts reicht */
const reichweite = (z) => { const b = breite(z), a = (/text-anchor="(\w+)"/.exec(z) || [])[1]; return a === 'end' ? [b, 0] : a === 'middle' ? [b / 2, b / 2] : [0, b] }

export function zerlege(svg) {
  const zeilen = svg.slice(svg.indexOf('>') + 1).replace(/<\/svg>\s*$/, '').split(/\n|(?<=<\/text>)(?=<)|(?<=\/>)(?=<)/)
  const aus = [], titel = [], listen = [], notizen = [], texte = [] // texte: [x, y, links, rechts, höchste Vergrößerung]
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i]
    if (!z || /width="1600" height="\d+" fill/.test(z) || /· Maße in cm, aus/.test(z)) continue // Papier und Fußzeile
    // Überschrift: Nummernkreis, Titel, Untertitel
    if (kreisR(z) === 17) { i += 1; continue }
    if (istText(z) && zahl(z, 'font-size') === 25) {
      const t = { x: zahl(z, 'x'), y: zahl(z, 'y'), t: inhalt(z).replace(/ und Prüfliste$/, ''), sub: '' }
      if (istText(zeilen[i + 1]) && /fill="#6b5a48"/.test(zeilen[i + 1])) t.sub = inhalt(zeilen[++i])
      titel.push(t); continue
    }
    // Liste: Kopf (fett, 20), dann Punkt oder Kästchen mit ein bis drei Zeilen
    const punkt = (q) => (/^<rect /.test(q || '') && zahl(q, 'width') === 16 && zahl(q, 'height') === 16 ? 'haken' : kreisR(q) === 4 ? 'punkt' : null)
    if (istText(z) && zahl(z, 'font-size') === 20 && punkt(zeilen[i + 1])) {
      const l = { kopf: inhalt(z), haken: punkt(zeilen[i + 1]) === 'haken', punkte: [] }
      while (punkt(zeilen[i + 1])) {
        const x = zahl(zeilen[i + 1], zeilen[i + 1].startsWith('<rect') ? 'x' : 'cx'), w = []
        i += 1
        while (istText(zeilen[i + 1]) && zahl(zeilen[i + 1], 'font-size') === 18 && Math.abs(zahl(zeilen[i + 1], 'x') - x - 24) < 8) w.push(inhalt(zeilen[++i]))
        l.punkte.push(w.join(' '))
      }
      listen.push(l); continue
    }
    // Nummer im Kreis
    if (kreisR(z) >= 9 && istText(zeilen[i + 1]) && weiss(zeilen[i + 1])) { aus.push(gruppe(zahl(z, 'cx'), zahl(z, 'cy'), [z, zeilen[++i]], 'zs-n')); continue }
    // Hinweis: Linie, Punkt, Buchstabe, Text. Wächst vom Ende der Linie aus
    if ((kreisR(z) === 3.5 || (kreisR(z) === 4 && / fill="#3d2410"/.test(z))) && /^<line /.test(zeilen[i - 1] || '')) {
      aus.push(z)
      const v = zeilen[i - 1], x = zahl(v, 'x2'), y = zahl(v, 'y2'), g = []
      if (/^<rect /.test(zeilen[i + 1] || '') && zahl(zeilen[i + 1], 'rx') === 5) g.push(zeilen[++i], zeilen[++i])
      while (istText(zeilen[i + 1]) && zahl(zeilen[i + 1], 'font-size') === 18 && / fill="#3d2410"/.test(zeilen[i + 1]) && Math.abs(zahl(zeilen[i + 1], 'y') - y) < 70 && Math.abs(zahl(zeilen[i + 1], 'x') - x) < 70) g.push(zeilen[++i])
      if (g.length) {
        const t = g.filter((q) => istText(q) && !weiss(q)), ende = /text-anchor="end"/.test(t[0] || ''), weit = Math.max(0, ...t.map((q) => Math.abs(zahl(q, 'x') - x) + breite(q)))
        texte.push([x, y, ende ? weit : 0, ende ? 0 : weit, weit > 360 ? 1.15 : 9])
      }
      if (g.length) aus.push(gruppe(x, y, g.map((q) => (istText(q) && !weiss(q) ? q.replace('<text ', '<text class="zs-t" ') : q)), 'zs-s', `;--m:${texte.length ? texte[texte.length - 1][4] : 9}`))
      continue
    }
    // Ganzer Satz unter der Zeichnung: steht auf der Seite als Text
    if (istText(z) && !/rotate/.test(z) && inhalt(z).length > 44) { notizen.push({ x: zahl(z, 'x'), y: zahl(z, 'y'), t: inhalt(z) }); continue }
    if (istText(z) && !weiss(z) && !/rotate/.test(z)) {
      const [l, r] = reichweite(z), t = [zahl(z, 'x'), zahl(z, 'y'), l, r, 9, zahl(z, 'font-size')]
      texte.push(t); aus.push({ z, t }); continue
    }
    if (istText(z)) { aus.push(gruppe(zahl(z, 'x'), zahl(z, 'y'), [weiss(z) ? z : z.replace('<text ', '<text class="zs-t" ')])); continue }
    aus.push(z)
  }
  // Maßzahlen nur so weit vergrößern, dass sie sich nicht berühren
  const frei = texte.filter((t) => t[5])
  for (const a of frei) {
    for (const b of frei) {
      const dx = b[0] - a[0], dy = Math.abs(b[1] - a[1])
      if (a === b || dy > 40 || Math.abs(dx) > 400) continue
      const quer = Math.abs(dx) / ((dx >= 0 ? a[3] + b[2] : a[2] + b[3]) + 5), hoch = dy / (a[5] * 0.85)
      a[4] = Math.min(a[4], Math.max(0.8, quer, hoch))
    }
  }
  const zeichnung = aus.map((q) => (q.z ? gruppe(q.t[0], q.t[1], [q.z.replace('<text ', '<text class="zs-t" ')], 'zs-s', `;--m:${q.t[4].toFixed(2)}`) : q)).join('\n')
  return { zeichnung, titel, listen, notizen, texte: texte.map((t) => t.slice(0, 5)) }
}

/** Überschrift, die zu einem Ausschnitt gehört: die letzte oberhalb, bei zweien nebeneinander die passende Spalte */
export function titelFuer(titel, [x, y, w, h]) {
  const mx = x + w / 2, da = titel.filter((t) => t.y < y + h / 2 && t.x <= mx)
  return da.sort((a, b) => (Math.abs(a.y - b.y) > 60 ? b.y - a.y : b.x - a.x))[0] || titel[0] || null
}
