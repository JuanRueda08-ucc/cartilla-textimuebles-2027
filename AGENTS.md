# AGENTS.md

Instrucciones para cualquier agente de código (Claude Code, Codex, Cursor,
Copilot, etc.) que trabaje en este repo. **Lee primero `CONTEXT.md`:** ahí
están el porqué, las decisiones tomadas y la hoja de ruta.

## Qué es

Sitio estático que muestra, página por página, la cartilla de Textimuebles
Ecuador (58 páginas, 4 líneas: Hogar, Colchones, Oficina, Insumos). Se publica
en Vercel desde `public/`. No hay framework, dependencias npm ni paso de build.

## Reglas que no se rompen

1. **Pixel perfect.** Las imágenes de `public/pages/` son el PDF original sin
   pérdida. Nunca las edites, recomprimas con pérdida, redimensiones ni
   reemplaces a mano. Solo se regeneran con `tools/extract_pages.py` y se
   validan con `tools/verify_pages.py`.
2. **No se rediseña la cartilla.** Prohibido maquetar en HTML/CSS el contenido
   de las páginas, ponerle filtros, recortarla o superponerle elementos
   visibles. La página siempre se muestra entera y con su proporción exacta
   (1523 / 1890).
3. **Las zonas clicables son invisibles.** Cualquier interacción sobre una
   página (WhatsApp, enlaces) se hace con `hotspots` en `public/catalog.js`,
   como `<a>` transparentes, sin dibujar nada encima.
4. **Nunca subas el PDF original** (184 MB, supera el límite de GitHub).
   `*.pdf` está en `.gitignore`. La única excepción es la versión ligera
   descargable, `public/descargas/*.pdf` (~22 MB), que se genera con
   `tools/build_pdf.py` y nunca se edita a mano.
5. **Los datos van en `public/catalog.js`.** Rangos de líneas, total de
   páginas y zonas clicables se cambian ahí, no en `app.js`.
6. Interfaz en **español**. Sin dependencias externas (ni CDN ni fuentes
   remotas), salvo que el usuario lo pida. Las fuentes se autoalojan en
   `public/fonts/` junto con su licencia.
7. **Respeta la identidad de Textimuebles** (detalle en `CONTEXT.md`,
   decisión 8): Montserrat, rojo `#df0a0e`, grises `#454545` / `#9d9d9d`,
   títulos "LÍNEA X" en rojo y mayúsculas, botones redondos rojos. Usa las
   variables de `:root` en `styles.css`, sin colores sueltos. El logo no se
   deforma ni se recolorea.

## Comandos

```bash
# Servidor local en http://localhost:8080
python -m http.server 8080 --directory public

# Regenerar páginas y miniaturas desde el PDF (requiere pymupdf y Pillow)
python tools/extract_pages.py "cartilla ecuador 31 de agosto.pdf"

# Regenerar el PDF descargable ligero (JPEG calidad 85, ~22 MB)
python tools/build_pdf.py "cartilla ecuador 31 de agosto.pdf"

# Verificar pixel perfect (debe decir 58/58)
python tools/verify_pages.py "cartilla ecuador 31 de agosto.pdf"

# Desplegar (o importar el repo en Vercel: framework "Other", sin build)
npx vercel        # preview
npx vercel --prod # producción
```

Python: `pip install pymupdf pillow`. No ejecutes estos scripts con
`python -I`: Pillow está en el site-packages del usuario.

## Mapa del código

| Archivo              | Responsabilidad |
|----------------------|-----------------|
| `public/index.html`  | Marcado de inicio, visor y panel de páginas |
| `public/styles.css`  | Estilos de la interfaz. La hoja usa `container-type: size` + `min(100cqw, 100cqh·ratio)` para encajar sin deformar |
| `public/app.js`      | Rutas por hash (`#linea/n`), navegación, animación de hoja (`turnLeaf`), gestos, teclado, ampliar, zonas, editor `?editor=1` |
| `public/catalog.js`  | Datos: `lines`, `edition`, `download` (PDF), `brand` (textos y redes), `totalPages`, `pageWidth/Height`, `hotspots` |
| `public/descargas/`  | PDF ligero descargable (generado, no editar) |
| `public/brand/`, `public/fonts/` | Logo, isotipo y fuentes autoalojadas |
| `tools/*.py`         | Extracción, verificación y PDF ligero desde el PDF original |
| `vercel.json`        | `outputDirectory: public`, sin build, caché de imágenes 1 día + SWR 7 días |

## Tareas frecuentes

**Agregar una zona clicable (p. ej. WhatsApp):** abre
`http://localhost:8080/?editor=1#<linea>/<n>`, arrastra sobre el producto,
pega el objeto copiado en `hotspots` de `public/catalog.js` y completa
`label` y `href`. Revísalo con `?hotspots=1`. Formato:

```js
{ page: 11, x: 4, y: 6, w: 44, h: 30, label: "Silla bar Versalles",
  href: "https://wa.me/593XXXXXXXXX?text=Hola,%20me%20interesa%20..." }
```

`page` es el número global del PDF (1–58), no el número dentro de la línea.

**Cambiar rangos de líneas o reemplazar el PDF:** sigue "Cómo actualizar la
cartilla" en `CONTEXT.md`.

## Antes de dar algo por terminado

- Prueba en escritorio (≥1280 px) y móvil (375 × 812): inicio, cambio de
  línea, deslizar, teclado, panel de páginas, ampliar, botón Atrás.
- Sin errores en consola.
- Si tocaste `public/pages/`, `verify_pages.py` debe salir con 58/58.
- Commits en español, pequeños y descriptivos.
