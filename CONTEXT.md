# Contexto del proyecto: Cartilla Textimuebles Ecuador

Visor web de la cartilla (catálogo) **"cartilla ecuador 31 de agosto"** de
Textimuebles de Colombia, para publicar en **Vercel**. Repo:
`https://github.com/JuanRueda08-ucc/cartilla-textimuebles-2027`.

## Requisito principal: pixel perfect, sin cambiar nada

La cartilla debe verse **exactamente** igual que el PDF original. No se
rediseña, no se retoca y no se recrea en HTML/CSS.

### Por qué se usan imágenes y no HTML maquetado

El PDF fuente (Adobe Illustrator 30.7, 58 páginas, 548 × 680,4 pt) no tiene
texto ni vectores: **cada página es una única imagen aplanada** de
1535 × 1890 px. Rehacer el diseño en HTML/CSS nunca sería idéntico
(tipografías, sombras, degradados y fotos) y costaría semanas. Lo único
realmente pixel perfect es usar esas mismas imágenes.

- `tools/extract_pages.py` renderiza cada página a su densidad nativa
  (1890 px de alto → **1523 × 1890 px**) y la guarda como **WebP sin
  pérdida** en `public/pages/pNN.webp`.
- `tools/verify_pages.py` comprueba que las 58 imágenes son idénticas píxel a
  píxel al PDF. Última verificación: **58/58 idénticas** (11-dic-2026).
- Las miniaturas `public/thumbs/pNN.webp` (480 px de ancho, con pérdida) son
  solo para navegación: portadas del inicio, panel de páginas y relleno
  mientras carga la página completa.
- Peso: ~68 MB en páginas y ~2 MB en miniaturas, frente a 184 MB del PDF. El
  visor solo descarga la página actual y precarga las vecinas.

## Líneas de producto (rango de páginas del PDF)

| Línea      | id          | Páginas | Portada | Contenido                                               |
|------------|-------------|---------|---------|---------------------------------------------------------|
| Hogar      | `hogar`     | 1–27    | 1       | mesas comedor, sillas, butacos/sillas bar, alfombras, mesas de centro, espejos |
| Colchones  | `colchones` | 28–31   | 28      | colchones y almohadas (marca Homeflex)                  |
| Oficina    | `oficina`   | 32–39   | 32      | escritorios, mesas de juntas, sillas de oficina         |
| Insumos    | `insumos`   | 40–58   | 40      | patas, herrajes, rodachinas, espumas, pegante Fortex, hilos, grapadoras, mecanismos reclinables |

La fuente de verdad de estos rangos es `public/catalog.js`.

## Decisiones tomadas

1. **Formato:** visor página por página con un **selector de líneas al
   inicio** (la "idea 1" del cliente), no un PDF incrustado ni un scroll
   continuo.
2. **Inicio:** cuadrícula con las 4 portadas reales de cada línea (págs. 1,
   28, 32 y 40). La portada de la pág. 1 dice "LÍNEA HOGAR", así que no
   sirve como selector general; por eso se usan las cuatro portadas.
3. **Navegación:** flechas, deslizar en móvil, teclado (← → RePág AvPág,
   Inicio/Fin de la línea, `+`/`z` ampliar, Esc), pestañas de línea
   siempre visibles y panel de miniaturas. Pasar de la última página de una
   línea lleva a la portada de la siguiente.
4. **URLs compartibles:** `#hogar/5` = página 5 de Hogar. Pasar páginas no
   llena el historial; "Atrás" vuelve al inicio.
4b. **Botón "← Inicio"** (pedido del cliente): es lo primero de la barra del
   visor. En escritorio lleva texto; en móvil es solo la flecha. El isotipo
   "tm" y Esc hacen lo mismo. Si se entró desde el inicio (la entrada de
   historial lleva `{ fromHome: true }`), vuelve con `history.back()`, así
   que el botón y el "Atrás" del navegador se comportan igual y no se
   acumulan entradas. Si se llegó por un enlace directo, crea la entrada del
   inicio.
5. **Ampliar:** doble clic o botón de lupa (≥2,2× o tamaño real). En móvil
   también funciona el pellizco nativo.
5b. **Animación al pasar página: doblez desde la esquina** (`turnLeaf` en
   `app.js`). El cliente pidió un doblez desde la esquina y que fuera sutil,
   en lugar del giro 3D de la primera versión. Cómo funciona:
   - La esquina inferior derecha se lleva hacia la izquierda. La línea de
     doblez es la mediatriz entre la esquina y su posición.
   - La zona levantada deja ver la página siguiente debajo, y encima aparece
     el reverso del papel (la "solapa"), que es el reflejo de esa zona.
   - Cada fotograma se dibuja con `clip-path` + `requestAnimationFrame` (650
     ms, ease-in-out), sin librerías.
   - Es sutil a propósito: reverso blanco con degradado suave, sombra corta
     en el pliegue y drop-shadow ligero en la solapa.
   - Hacia atrás es la misma animación invertida, con la página de destino.
   - Usa capas temporales (`.turn-top`, `.turn-flap`, `.turn-shade`,
     `.turn-under`) que se borran al terminar, así que en reposo siempre
     queda la imagen original y el pixel perfect no se ve afectado.
   - Si se pulsa rápido, la animación en curso se corta y empieza la
     siguiente. Se desactiva con `prefers-reduced-motion`.
   - Para probarla: con el panel del navegador oculto, `requestAnimationFrame`
     se ralentiza a ~1 fps; hay que mostrarlo para ver la velocidad real.
6. **Stack:** HTML + CSS + JS sin frameworks ni build. Sitio estático en
   `public/`.
7. **El PDF original no va al repo:** pesa 184 MB y GitHub no admite
   archivos de más de 100 MB (`*.pdf` en `.gitignore`). Se guarda aparte;
   las imágenes de `public/` sí se versionan.
7b. **Descarga del PDF** (pedido del cliente): botón rojo "Descargar PDF"
   en el inicio e ícono de descarga en la barra del visor.
   - Se sirve una **versión ligera**, `public/descargas/catalogo-textimuebles-ecuador.pdf`
     (**22 MB**), generada con `tools/build_pdf.py`. Tiene las mismas 58
     páginas, el mismo tamaño de página y la misma resolución (1535 × 1890 px),
     con las imágenes en JPEG de calidad 85.
   - Fidelidad medida contra el original: PSNR de 36–40 dB; el texto pequeño
     se ve igual a 100 %. Es 8 veces más liviana y se puede bajar en celular.
   - Se baja con el nombre "Catalogo Textimuebles Ecuador.pdf". Ruta, nombre y
     peso se configuran en `download` de `public/catalog.js`. Si el cliente
     quiere ofrecer el original exacto, hay que alojarlo fuera (Drive,
     Vercel Blob…) y cambiar el `href`.
   - La descarga es la única excepción a la regla pixel perfect: el visor
     sigue usando las imágenes sin pérdida.
8. **Identidad de marca** (pedido del cliente: "esencia Textimuebles"),
   tomada del logo y de https://textimueblesdecolombia.com/:
   - **Colores:** rojo del logo `#df0a0e`; gris carbón `#454545` (franjas y
     barras); gris acero `#9d9d9d` (cabecera); texto `#33373d` y secundario
     `#69727d`; fondo claro `#f5f5f5`.
   - **Tipografía:** Montserrat, la misma de la web. "Catálogo" va en Kaushan
     Script, un pincel parecido al "Catalogo" de las portadas del PDF. Ambas
     son OFL, autoalojadas en `public/fonts/` (sacadas de Fontsource en
     npm), sin CDN.
   - **Elementos:** franja superior "Síguenos en" con redes, cabecera gris con
     motivo de carretes (SVG propio inspirado en el espiral del isotipo, no
     copiado de la web), logo en tarjeta blanca, líneas rojas de 4 px bajo
     las barras, títulos "LÍNEA X" en rojo y mayúsculas, tarjetas blancas
     redondeadas, botones redondos rojos (como el carrito de la web) y pie
     gris carbón.
   - **Logo:** `public/brand/logo.png` (200 × 200, entregado por el cliente) e
     `isotipo.png` (el cuadro rojo "tm", recortado del logo, usado en la
     barra del visor y como favicon). Si llega un logo en mejor resolución o
     en SVG, reemplazarlos.
   - **Redes y textos:** en `brand` de `public/catalog.js` (Facebook,
     Instagram y la tienda MercadoShops de Colombia). **Pendiente:**
     confirmar si Ecuador tiene redes o tienda propias.

## Estructura

```
public/               ← lo que publica Vercel (outputDirectory)
  index.html          inicio + visor + panel de páginas
  styles.css          estilos de la interfaz (nunca de la página)
  app.js              rutas, navegación, gestos, ampliar, zonas, editor
  catalog.js          DATOS: líneas, marca/redes, tamaño de página, zonas
  pages/pNN.webp      58 páginas, WebP sin pérdida (NO editar a mano)
  thumbs/pNN.webp     miniaturas
  brand/              logo.png, isotipo.png (favicon y barra del visor)
  fonts/              Montserrat y Kaushan Script (woff2 + licencias OFL)
  descargas/          PDF ligero descargable (~22 MB, generado)
tools/
  extract_pages.py    PDF → public/pages + public/thumbs
  verify_pages.py     comprueba pixel perfect contra el PDF
  build_pdf.py        PDF original → public/descargas (versión ligera)
vercel.json           salida en public/, sin build, cabeceras de caché
.claude/launch.json   servidor local (python http.server :8080)
```

## Hoja de ruta (opciones para más adelante)

El cliente quiere estas opciones. Están por orden de prioridad:

1. **Zonas clicables por producto → pedir por WhatsApp.** *La infraestructura
   ya está lista.* Se agregan objetos a `hotspots` en `public/catalog.js`
   (coordenadas en % de la página) y el visor dibuja enlaces invisibles
   encima, sin tocar la imagen. Herramientas incluidas:
   - `?editor=1`: arrastra sobre la página y el objeto de la zona se imprime
     en consola y se copia al portapapeles.
   - `?hotspots=1`: muestra las zonas en rojo para revisarlas.
   - **Falta:** el número de WhatsApp de Ecuador y el texto del mensaje.
     Pedírselos al cliente.
2. **Buscador de productos.** Las páginas no tienen texto, así que hace falta
   un índice manual `{ nombre, línea, página }` (p. ej. "Silla bar Versalles
   → pág. 11"). Puede salir de las mismas zonas clicables (su `label`).
3. **Analítica:** Vercel Web Analytics, para ver qué líneas y páginas se miran
   más (un script en `index.html` y activarlo en el panel de Vercel).
4. **PWA / sin conexión:** manifest + service worker, para instalarla en el
   celular y verla sin internet (ojo: ~70 MB en caché).
5. ~~Descarga del PDF~~ → **hecho** (decisión 7b), con la versión ligera
   de 22 MB.

## Cómo actualizar la cartilla cuando llegue un PDF nuevo

1. Copiar el PDF en la raíz del proyecto (queda ignorado por git).
2. `python tools/extract_pages.py "<archivo>.pdf"`
3. Si cambió el número de páginas, borrar las imágenes sobrantes de
   `public/pages` y `public/thumbs`.
4. Ajustar `totalPages`, `lines` (y `pageWidth`/`pageHeight` si cambió el
   tamaño) en `public/catalog.js`.
5. Revisar las zonas clicables: sus coordenadas dependen del diseño de cada
   página.
6. `python tools/verify_pages.py "<archivo>.pdf"` → debe dar N/N idénticas.
6b. `python tools/build_pdf.py "<archivo>.pdf"` para regenerar el PDF
   descargable, y actualizar `size` en `download` de `public/catalog.js`.
7. Probar en local, hacer commit y push (Vercel despliega solo).
