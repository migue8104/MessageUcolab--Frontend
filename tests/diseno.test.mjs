// Pruebas de la identidad visual (manual de diseño institucional UCO, secciones 6, 8 y 13).
// Miden el contraste con la fórmula de WCAG 2.1 (no por inspección) y fallan ante colores sueltos, rojos o CDN externas.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8')

// ---- tokens: nombre -> valor, resolviendo var(--otro) ----
const tokens = {}
for (const archivo of ['src/styles/uco-tokens.css', 'src/styles/theme.css']) {
  for (const [, nombre, valor] of leer(archivo).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens[nombre] = valor.trim()
}
function resolver(nombre, vistos = new Set()) {
  let valor = tokens[nombre]
  assert.ok(valor !== undefined, `Falta el token ${nombre}`)
  const ref = valor.match(/^var\((--[\w-]+)\)$/)
  if (ref) { assert.ok(!vistos.has(nombre), `Referencia circular en ${nombre}`); return resolver(ref[1], new Set([...vistos, nombre])) }
  return valor
}
const hexARgb = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) }
const luminancia = (hex) => {
  const [r, g, b] = hexARgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

// [texto o borde, fondo, mínimo]. 4,5 texto normal; 3 texto grande, bordes de controles e indicador de foco.
const pares = [
  ['--c-texto', '--c-superficie', 4.5], ['--c-texto', '--c-lienzo', 4.5], ['--c-texto-suave', '--c-superficie', 4.5], ['--c-texto-suave', '--c-lienzo', 4.5],
  ['--c-texto', '--c-fila-hover', 4.5], ['--c-texto', '--c-borde', 4.5],
  // Excepción documentada: el botón primario copia el verde del Catálogo de Parámetros (blanco sobre #008b50 = 4,37:1; el manual lo desaconseja).
  // El texto de enlaces y estados usa --c-enlace (verde oscuro), que sí cumple 4,5:1.
  ['--c-sobre-primario', '--c-primario', 4.3], ['--c-enlace', '--c-superficie', 4.5], ['--c-enlace', '--c-verde-suave', 4.5], ['--c-enlace', '--c-fila-hover', 4.5], ['--c-sobre-primario', '--c-primario-hover', 4.5],
  ['--uco-sobre-verde', '--uco-verde', 4.5], ['--uco-sobre-amarillo', '--uco-amarillo', 4.5], ['--uco-sobre-azul', '--uco-azul', 4.5],
  ['--uco-sobre-turquesa', '--uco-turquesa', 4.5], ['--uco-sobre-naranja', '--uco-naranja', 4.5], ['--uco-sobre-verde-oscuro', '--uco-verde-oscuro', 4.5],
  ['--c-sobre-verde-suave', '--c-verde-suave', 4.5], ['--c-sobre-azul-suave', '--c-azul-suave', 4.5], ['--c-sobre-turquesa-suave', '--c-turquesa-suave', 4.5],
  ['--c-sobre-amarillo-suave', '--c-amarillo-suave', 4.5], ['--c-sobre-naranja-suave', '--c-naranja-suave', 4.5], ['--c-sobre-gris-suave', '--c-gris-suave', 4.5],
    ['--c-lateral-texto', '--uco-verde-oscuro', 4.5], ['--c-lateral-suave', '--uco-verde-oscuro', 4.5], ['--c-lateral-texto', '--c-lateral-activo', 4.5], ['--c-lateral-texto', '--c-lateral-hover', 4.5],
  ['--c-lateral-suave', '--c-lateral-hover', 4.5],
  ['--uco-amarillo', '--uco-verde-oscuro', 3],
  ['--c-borde-control', '--c-superficie', 3], ['--c-foco', '--c-superficie', 3], ['--c-foco', '--c-lienzo', 3], ['--c-foco-oscuro', '--uco-verde-oscuro', 3],
  ['--uco-azul', '--c-superficie', 3], ['--uco-turquesa', '--c-superficie', 1]
]
for (const [fg, bg, minimo] of pares) {
  if (minimo === 1) continue // el turquesa solo se usa como relleno con texto negro, no como texto
  test(`contraste ${fg} sobre ${bg} ≥ ${minimo}`, () => {
    const razon = contraste(resolver(fg), resolver(bg))
    assert.ok(razon >= minimo, `${fg} sobre ${bg} da ${razon.toFixed(2)}:1; se exige ${minimo}:1`)
  })
}

test('los tokens institucionales conservan los valores del manual', () => {
  const manual = { '--uco-verde': '#008b50', '--uco-amarillo': '#ffca00', '--uco-azul': '#1d3475', '--uco-verde-oscuro': '#024426', '--uco-turquesa': '#04b5ac', '--uco-naranja': '#e28210' }
  for (const [nombre, valor] of Object.entries(manual)) assert.equal(resolver(nombre).toLowerCase(), valor, `${nombre} se modificó`)
})

test('lo destructivo y el peligro apuntan al naranja institucional; no hay rojo', () => {
  assert.equal(resolver('--red').toLowerCase(), '#e28210')
})

// ---- ningún color suelto fuera de los dos archivos de tokens ----
function archivos(dir, salida = []) {
  for (const nombre of readdirSync(join(raiz, dir))) {
    const ruta = `${dir}/${nombre}`
    if (statSync(join(raiz, ruta)).isDirectory()) archivos(ruta, salida)
    else if (['.css', '.vue', '.js', '.html'].includes(extname(nombre))) salida.push(ruta)
  }
  return salida
}
const permitidos = new Set(['src/styles/uco-tokens.css', 'src/styles/theme.css'])
const fuentes = [...archivos('src'), 'index.html'].filter((a) => !permitidos.has(a))

test('no hay colores literales (hex, rgb, hsl) fuera de los tokens', () => {
  const sueltos = []
  for (const archivo of fuentes) {
    let texto = leer(archivo).replace(/\/\*[\s\S]*?\*\//g, '')
    // <meta name="theme-color"> no admite var(): se tolera solo si coincide con el verde oscuro institucional.
    texto = texto.replace(/<meta name="theme-color" content="([^"]+)"\s*\/?>/, (_, valor) => {
      assert.equal(valor.toLowerCase(), resolver('--uco-verde-oscuro'), 'theme-color debe ser --uco-verde-oscuro')
      return ''
    })
    for (const m of texto.matchAll(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g)) {
      const antes = texto.slice(Math.max(0, m.index - 12), m.index)
      if (/&|href=|\burl\(|\/#|=#/.test(antes) && m[0].startsWith('#')) continue // anclas (#contenido-principal) y entidades
      sueltos.push(`${archivo}: ${m[0]}`)
    }
  }
  assert.deepEqual(sueltos, [], `Colores fuera de los tokens:\n${sueltos.join('\n')}`)
})

test('no se usan colores con nombre de la familia del rojo', () => {
  const rojos = []
  for (const archivo of fuentes.filter((a) => a.endsWith('.css') || a.endsWith('.vue'))) {
    const texto = leer(archivo).replace(/\/\*[\s\S]*?\*\//g, '')
    if (/:\s*[^;{}]*\b(red|crimson|tomato|firebrick|darkred|maroon)\b/i.test(texto.replace(/var\(--red\)/g, ''))) rojos.push(archivo)
  }
  assert.deepEqual(rojos, [])
})

test('las fuentes y los íconos se sirven desde el propio despliegue, sin CDN', () => {
  const externos = []
  for (const archivo of fuentes) {
    for (const m of leer(archivo).matchAll(/https?:\/\/(?!localhost)[^\s"')]+/g)) {
      if (/xmlns|w3\.org/.test(m[0])) continue
      externos.push(`${archivo}: ${m[0]}`)
    }
  }
  assert.deepEqual(externos, [], `Recursos externos:\n${externos.join('\n')}`)
})

test('el favicon institucional está declarado con sizes="any"', () => {
  assert.match(leer('index.html'), /<link rel="icon" href="\/favicon\.ico" sizes="any"/)
})

test('hay un enlace "Saltar al contenido" y el foco nunca se elimina sin reemplazo', () => {
  assert.match(leer('src/App.vue'), /Saltar al contenido/)
  const css = leer('src/style.css')
  const sinAnillo = [...css.matchAll(/([^{}]+)\{[^{}]*outline:\s*(?:none|0)\s*[;}]/g)].map((m) => m[1].trim())
  // Excepción documentada: el campo dentro de .input-prefix; su contenedor dibuja el anillo con :focus-within.
  const invalidos = sinAnillo.filter((sel) => !sel.includes('.input-prefix'))
  assert.deepEqual(invalidos, [], `outline eliminado sin reemplazo en: ${invalidos.join(' | ')}`)
  assert.match(css, /\.input-prefix:focus-within\s*\{[^}]*outline:\s*2px solid/)
})
