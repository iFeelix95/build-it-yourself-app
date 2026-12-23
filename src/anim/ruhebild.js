/**
 * Ruhebild: Sobald sich im Bild nichts mehr bewegt, wird es über viele Einzelbilder hinweg immer besser.
 *
 * Jedes Einzelbild ist ein ganz normales Echtzeitbild mit leicht verändertem Licht:
 *  - Raumlicht aus jeweils einer anderen Richtung, meist von der Fensterseite, sonst von überall oben, mit echtem Schatten
 *    → weiche Schatten in Ecken und hinter Bauteilen, wie bei einer großen Fotoleuchte
 *  - Sonne minimal versetzt → Schattenkanten werden mit dem Abstand weicher
 *  - Bild um Bruchteile eines Pixels versetzt → glatte Kanten
 *  - Auge minimal versetzt, scharf auf den Einbau → leichte Tiefenschärfe wie bei einem Foto
 * Der Mittelwert aller Bilder wird über das Echtzeitbild geblendet. Bewegt sich etwas, beginnt es von vorn.
 * Danach wird nichts mehr gezeichnet, das schont den Akku.
 */
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

/** gleichmäßig verteilte Folge in [0, 1) (R2-Folge), Index i, Achse k */
const G = [0.7548776662466927, 0.5698402909980532, 0.8191725133961645, 0.6710436067037893, 0.5497004779019703, 0.4503]
const folge = (i, k) => (0.5 + (i + 1) * G[k]) % 1

const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }'

/**
 * @param {{ renderer, scene, camera, sun, umkreis: number, mitte: THREE.Vector3, fenster: THREE.Vector3,
 *           himmel?: number, bilder?: number, raumlicht?: number, genauer?: boolean }} o
 *   umkreis/mitte = Bereich (m), in dem Raumlicht Schatten wirft · himmel = Anteil, der von überall oben kommt (Rest: Fensterseite)
 *   fenster = Richtung zum Licht · raumlicht = seine Stärke. Im bewegten Bild kommt es fest aus dieser Richtung
 *   genauer = Schatten im bewegten Bild jedes Mal neu rechnen, sonst nur jedes dritte Bild (Handy)
 */
export function createRuhebild({ renderer, scene, camera, sun, mitte, umkreis, fenster, himmel = 0.25, bilder = 128, raumlicht = 3.6, genauer = true }) {
  const genau = !!renderer.extensions.get('EXT_color_buffer_float')
  const typ = genau ? THREE.FloatType : THREE.HalfFloatType
  const ziel = (t, depth) => new THREE.WebGLRenderTarget(2, 2, { type: t, depthBuffer: depth, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const einzel = ziel(THREE.HalfFloatType, true)
  let summe = ziel(typ, false), neu = ziel(typ, false)

  const mischen = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false,
    // sehr helle Einzelpunkte (Spiegelungen) deckeln, sonst bleiben sie als Flecken stehen
    fragmentShader: 'uniform sampler2D a, b; uniform float k; varying vec2 vUv; void main() { gl_FragColor = vec4( mix( texture2D( a, vUv ).rgb, min( texture2D( b, vUv ).rgb, vec3( 12.0 ) ), k ), 1.0 ); }',
  }))
  const zeigen = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { bild: { value: null }, deckung: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false, transparent: true,
    fragmentShader: 'uniform sampler2D bild; uniform float deckung; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( bild, vUv ).rgb, 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.a = deckung; }',
  }))

  const schatten = genauer || umkreis > 5 ? 2048 : 1024
  const licht = new THREE.DirectionalLight('#fbf6ee', raumlicht * 1.25)
  licht.castShadow = true
  const key = fenster.clone().normalize(), heim = mitte.clone().addScaledVector(key, umkreis * 3)
  licht.position.copy(heim)
  licht.shadow.mapSize.set(schatten, schatten); licht.shadow.radius = 2; licht.shadow.bias = -0.0004; licht.shadow.normalBias = 0.004 * umkreis; licht.shadow.autoUpdate = false; licht.shadow.needsUpdate = true
  Object.assign(licht.shadow.camera, { left: -umkreis, right: umkreis, top: umkreis, bottom: -umkreis, near: 0.1, far: umkreis * 6 })
  licht.target.position.copy(mitte)
  scene.add(licht, licht.target)

  const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), sonne = new THREE.Vector3(), re = new THREE.Vector3(), ob = new THREE.Vector3(), vorn = new THREE.Vector3(), fokus = new THREE.Vector3()
  let n = 0, b = 2, h = 2, veraltet = true, takt = 0, rest = 0

  return {
    /** Raumlicht an/aus (aus = einfachste Stufe auf langsamen Geräten) */
    raumlicht(an) { licht.visible = an; if (an) licht.shadow.needsUpdate = true },
    get anzahl() { return n },
    get fertig() { return n >= bilder },
    /** Anteil, mit dem das Ruhebild das Echtzeitbild schon verdeckt */
    get deckung() { const x = Math.min(1, Math.max(0, (n - 6) / 26)); return x * x * (3 - 2 * x) },
    /** Bewegung beginnt: das feine Bild in wenigen Bildern ausblenden, damit es nicht sichtbar springt */
    neustart() { rest = Math.max(rest, this.deckung); n = 0 },
    get blendetAus() { return rest > 0.01 },
    ausblenden() { rest = Math.max(0, rest - 0.12); this.render(rest) },
    /** vor jedem Echtzeitbild: Schatten des Raumlichts auffrischen; true = dieses Mal neu gerechnet */
    vorEchtzeit() { const neuRechnen = veraltet || genauer || ++takt % 3 === 0; if (neuRechnen) licht.shadow.needsUpdate = true; veraltet = false; return neuRechnen },
    setSize(w, hh) {
      const v = renderer.getPixelRatio(); b = Math.max(2, Math.round(w * v)); h = Math.max(2, Math.round(hh * v))
      for (const z of [einzel, summe, neu]) z.setSize(b, h)
      n = 0; rest = 0
    },
    /** ein weiteres Einzelbild rechnen; `abstand` = Entfernung (m), auf die scharf gestellt wird */
    schritt(abstand) {
      if (n >= bilder) return
      pos.copy(camera.position); quat.copy(camera.quaternion); sonne.copy(sun.position)
      // Auge auf der Linse verschieben, Blick bleibt auf der scharfen Ebene
      const r = Math.min(0.006, 0.00125 * abstand) * Math.sqrt(folge(n, 0)), w = folge(n, 1) * 2 * Math.PI
      re.set(1, 0, 0).applyQuaternion(quat); ob.set(0, 1, 0).applyQuaternion(quat); vorn.set(0, 0, -1).applyQuaternion(quat)
      fokus.copy(pos).addScaledVector(vorn, abstand)
      camera.position.addScaledVector(re, r * Math.cos(w)).addScaledVector(ob, r * Math.sin(w))
      camera.up.copy(ob); camera.lookAt(fokus); camera.up.set(0, 1, 0)
      camera.setViewOffset(b, h, folge(n, 2) - 0.5, folge(n, 3) - 0.5, b, h)
      camera.updateMatrixWorld()
      // Raumlicht: ein Teil aus einem Kegel um das Fenster, der Rest von überall oben
      const y = 0.1 + 0.9 * folge(n, 4), p = n * 2.399963, q = Math.sqrt(1 - y * y)
      re.set(q * Math.cos(p), y, q * Math.sin(p))
      if ((n * 0.618034) % 1 >= himmel) { re.multiplyScalar(0.42).add(key).normalize(); re.y = Math.max(re.y, 0.08) }
      licht.position.copy(mitte).addScaledVector(re.normalize(), umkreis * 3); licht.intensity = raumlicht; licht.shadow.needsUpdate = veraltet = true
      // Sonne: weiche Halbschatten
      const d = sun.position.distanceTo(sun.target.position) * 0.018
      sun.position.add(re.set(folge(n, 2) - 0.5, folge(n, 3) - 0.5, folge(n, 0) - 0.5).multiplyScalar(2 * d))
      sun.shadow.needsUpdate = true // auch wenn der Sonnenschatten nicht jedes Bild neu gerechnet wird (look.js, Stufe 2)
      renderer.setRenderTarget(einzel); renderer.render(scene, camera); sun.shadow.needsUpdate = true
      // zurückstellen
      licht.position.copy(heim); licht.intensity = raumlicht * 1.25; sun.position.copy(sonne)
      camera.clearViewOffset(); camera.position.copy(pos); camera.quaternion.copy(quat); camera.updateMatrixWorld()
      // Mittelwert
      const m = mischen.material.uniforms
      m.a.value = summe.texture; m.b.value = einzel.texture; m.k.value = 1 / (n + 1)
      renderer.setRenderTarget(neu); mischen.render(renderer); renderer.setRenderTarget(null)
      ;[summe, neu] = [neu, summe]
      n++
    },
    /** Mittelwert über das Bild auf dem Schirm legen */
    render(deckung = this.deckung) {
      const u = zeigen.material.uniforms, alt = renderer.autoClear
      u.bild.value = summe.texture; u.deckung.value = deckung
      renderer.autoClear = false; renderer.setRenderTarget(null); zeigen.render(renderer); renderer.autoClear = alt
    },
    dispose() { for (const z of [einzel, summe, neu]) z.dispose(); for (const q of [mischen, zeigen]) { q.material.dispose(); q.dispose() }; licht.dispose() },
  }
}
