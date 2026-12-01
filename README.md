# Portafolio de Alejandro Villafuerte Díaz Leal

Sitio estático (un solo `index.html`, sin compilación) publicado en Vercel desde este repositorio.

## Qué se agregó a la versión original

El diseño, la escena 3D, la esfera de etiquetas, la terminal, la línea de tiempo, el modal por capas y el generador de CV en PDF se conservan sin cambios. Se añadió:

- **Niveles honestos de habilidad**: cada etiqueta marca experiencia práctica, conocimientos básicos o en desarrollo, con leyenda.
- **Contexto de uso**: cada grupo de habilidades indica dónde se aplicó.
- **Casos de estudio** dentro del modal de cada proyecto: objetivo, contribución, resultado y desafíos técnicos.
- **Sección Servicios** para clientes, con botón de cotización que preselecciona el formulario.
- **Formulario de contacto** con validación que prepara el mensaje por correo o WhatsApp (sin servidor ni almacenamiento).
- **Mensajes para reclutadores y clientes**, aviso de privacidad y enlace para saltar al contenido.
- **SEO**: URL canónica, imagen para compartir (`og.png`), datos estructurados, `robots.txt`, `sitemap.xml` y página `404.html`.
- **Encabezados de seguridad** en `vercel.json`.
- **Enlace de GitHub corregido** a `github.com/AlejandroVDL25` (el anterior daba error 404).
- **LinkedIn real** tomado del enlace del CV (`alejandro-villafuerte-díaz-leal-40837843a`); el anterior no correspondía al perfil. Si `DATA.linkedin` se deja vacío, LinkedIn se oculta en todo el sitio y en el PDF.
- **OTDR eliminado**: no aparece en el CV; la medición se describe con medidor de potencia óptica.
- **Error corregido del original**: las tarjetas aún no visibles tenían una proyección 3D que cubría la página y bloqueaba los botones "Descargar CV" y "Escribir por WhatsApp" del inicio al cargar. Ahora no captan clics hasta aparecer.

## Foto y ajustes responsivos (nov 2026)

- **Foto de perfil** (`foto-alejandro.webp` con respaldo `foto-alejandro.jpg`): en computadora aparece dentro del nodo de red de la escena 3D y lo sigue al mover el cursor; en celular y tablet, como avatar sobre el nombre. Si el 3D no carga, se muestra el avatar.
- **Imagen para compartir** (`og.png`) actualizada con la foto.
- **Laptops con pantalla baja** (1280×720, 1366×768): el inicio completo cabe sin desplazarse.
- **Celular**: botones del inicio a lo ancho, línea de tiempo más compacta, pestañas de habilidades sin recorte, esfera de etiquetas dentro del recuadro y datos de contacto que ya no se salen de la pantalla.

## Cómo actualizar el contenido

Todo el contenido vive en el objeto `DATA`, al inicio del `<script>` principal (entre `/*DATA-START*/` y `/*DATA-END*/`). El CV en PDF se genera a partir de esos mismos datos, así que se actualiza solo.

- **Niveles**: en `DATA.levels`, escribe el nombre exacto de la etiqueta con `"basico"` o `"desarrollo"`. Lo que no aparezca se muestra como experiencia práctica.
- **Dónde se aplicó**: campo `where` de cada grupo en `DATA.skills`.
- **Casos de estudio**: campo `caseStudy` de cada proyecto (`goal`, `role`, `result`, `challenges`).
- **Servicios**: arreglo `DATA.services` (íconos de https://lucide.dev).
- **Contacto**: `email`, `phone`, `phoneRaw`, `linkedin`, `github` y `githubUser`.

## Publicar

Sube los cambios a este repositorio (`git push`) y Vercel vuelve a publicar automáticamente. Si cambias de dominio, actualiza la URL en `index.html` (canonical, `og:url`, `og:image` y datos estructurados), `robots.txt` y `sitemap.xml`.

## Pruebas

```
pip install playwright && playwright install chromium
python -m http.server 8767
python tests/test_site.py
```

`tests/route_local.py` sirve copias locales de three.js, lucide y jsPDF para probar sin conexión; para probar con internet, quita la línea `pg.route(...)` del script. Para probar la versión publicada: `BASE_URL=https://portafolio-alexvdl.vercel.app/ python tests/test_site.py`.

## Proyectos y prototipos (30 nov 2026)

- **PagoIA** ahora enlaza a su versión publicada: https://pagoia.vercel.app/ y su descripción coincide con la app (pago de servicios del hogar).
- Se agregaron cinco prototipos de GitHub con su enlace en vivo, arquitectura por capas y caso de estudio: ORMAE Arquitectura, Joes Boutique, Paka Style, Catálogo Lily y Mercado Gastronómico Azteca. Aparecen bajo el filtro **Prototipos**.
- Los repositorios públicos muestran un enlace "Código"; Joes Boutique es privado y solo enlaza al sitio.
- El CV en PDF que genera el sitio sigue listando solo los trabajos principales; los prototipos se ven en el portafolio.
- Para agregar otro proyecto, copia una entrada de `DATA.projects` (campos `link` y `repo` opcionales). Dibujos disponibles en `visual`: `payments`, `catalog`, `fiber`, `tower`, `shop`, `page`.

## Pulido profesional (1 dic 2026)

Se conservó el diseño original (negro, azul y naranja, escena 3D, esfera, línea de tiempo y modal por capas) y se agregó:

- **Stack tecnológico con logotipos oficiales** (`/logos/*.svg`, 30 tecnologías) tomados de Simple Icons, Devicon e Iconify, con nivel, categoría y detalle de uso en un tooltip accesible por teclado. Se editan en `DATA.stack`.
- **Competencias en dos áreas**: Desarrollo de software e Infraestructura y telecomunicaciones (con redes LAN y conmutación a nivel básico).
- **Capturas reales** de seis proyectos en `/img/proyectos/` (WebP de 480 y 960 px con `srcset`). CAVA y FTTH conservan el dibujo isométrico.
- **Filtros nuevos**: Desarrollo web, Aplicaciones, Bases de datos y Telecomunicaciones; se ocultan solos si quedan vacíos.
- **Experiencia** con periodo de Telmex, prácticas de redes y "Lo que aprendí" en cada etapa.
- **Servicios** con beneficio, alcance y botón de WhatsApp con mensaje prellenado.
- **Hero** con la propuesta de valor; se presenta como egresado en proceso de titulación.
- **SEO**: título y descripción nuevos, Twitter Cards, favicon propio (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`) y un resumen con enlaces visible sin JavaScript.
- **Footer** con navegación, canales de contacto, aviso de privacidad y año automático.

Para agregar una captura: guarda `img/proyectos/<id>-480.webp` y `<id>-960.webp` (16:9) y pon `shot: "<id>"` en el proyecto.

## CAVA nuevamente en línea (1 dic 2026)

- Captura real de cava-comerzializadora.com en `img/proyectos/cava-*.webp`.
- Descripción, funcionalidades, arquitectura y caso de estudio actualizados según el sitio publicado (más de 76,000 productos, 34 marcas, búsqueda por SKU, fichas por producto y cotización por WhatsApp).
- Se quitaron menciones de la versión anterior (Tailwind, panel en localStorage) que ya no corresponden al sitio publicado.
