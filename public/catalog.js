// Datos de la cartilla. Es el ÚNICO archivo que hay que tocar al cambiar
// el contenido (nuevas páginas, líneas o zonas clicables).

window.CATALOG = {
  title: "Catálogo Textimuebles · Ecuador",
  // Tamaño en px de cada imagen de public/pages (ver tools/extract_pages.py).
  pageWidth: 1523,
  pageHeight: 1890,
  totalPages: 58,
  edition: "Ecuador · Agosto 2026",

  // PDF descargable: versión ligera generada con tools/build_pdf.py (el
  // original de 184 MB no cabe en GitHub). Si se aloja fuera (p. ej. el
  // original en Drive), basta con cambiar href, size y filename.
  download: {
    href: "descargas/catalogo-textimuebles-ecuador.pdf",
    filename: "Catalogo Textimuebles Ecuador.pdf",
    size: "22 MB",
  },

  // Marca: textos y redes (tomados de textimueblesdecolombia.com).
  brand: {
    name: "Textimuebles de Colombia",
    tagline: "Materias primas e insumos para la elaboración del mueble",
    website: "https://textimueblesdecolombia.com/",
    social: [
      { id: "facebook", label: "Facebook", href: "https://www.facebook.com/textimueblesdecolombiaoficial" },
      { id: "instagram", label: "Instagram", href: "https://www.instagram.com/textimueblesdecolombiaoficial/" },
      { id: "tienda", label: "Tienda en línea", href: "https://textimueblesdecolombiasas.mercadoshops.com.co/" },
    ],
  },

  // Líneas de producto: rango de páginas (1-based, inclusive).
  // La primera página de cada rango es la portada de la línea.
  lines: [
    { id: "hogar", name: "Hogar", start: 1, end: 27 },
    { id: "colchones", name: "Colchones", start: 28, end: 31 },
    { id: "oficina", name: "Oficina", start: 32, end: 39 },
    { id: "insumos", name: "Insumos", start: 40, end: 58 },
  ],

  // Zonas clicables invisibles sobre la página (fase futura, p. ej. pedir por
  // WhatsApp). Coordenadas en % de la página (0–100), medidas desde la
  // esquina superior izquierda. Ejemplo:
  // { page: 11, x: 4, y: 6, w: 44, h: 30, label: "Silla bar Versalles",
  //   href: "https://wa.me/593XXXXXXXXX?text=Hola,%20me%20interesa%20la%20silla%20bar%20Versalles" }
  hotspots: [],
};
