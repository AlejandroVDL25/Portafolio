# Portafolio de Alejandro Villafuerte Díaz Leal

Sitio estático (HTML + CSS + JavaScript, sin compilación) publicado en Vercel desde este repositorio.
Narrativa de scroll cinematográfica con 11 secciones numeradas, construida con GSAP 3.13 (ScrollTrigger + SplitText) y Three.js.

## Archivos

```
index.html            Estructura y todo el contenido de las 11 secciones (SEO, Open Graph y datos de persona en el <head>)
css/styles.css        Tokens de diseño, estilos de cada sección, versión para celular y estados de animación
js/main.js            Animaciones y comportamiento (comentado en español, un bloque por sección)
assets/img/           hero.webp, hero-640.webp, codigo-campo.webp, proyectos/ (capturas), logos/ (stack)
assets/cv/            CV en PDF con texto real (lo leen las bolsas de trabajo)
og.png                Imagen para compartir en redes
404.html, robots.txt, sitemap.xml, vercel.json, favicon.svg, favicon-32.png, apple-touch-icon.png
```

## Secciones

01 Inicio · 02 Enfoque · 03 Sobre mí · 04 Proyectos · 05 Stack y cifras · 06 Experiencia · 07 Servicios · 08 Proceso · 09 Paquetes · 10 Contacto · 11 Preguntas frecuentes · cierre + footer.

En celular (menos de 900 px al cargar), "Sobre mí" se fusiona con Enfoque y el menú se renumera solo (10 secciones).

## Cómo funciona la animación

- **Red de seguridad:** un script en el `<head>` pone la clase `html.js`. Si GSAP no carga en 2 segundos, se quita y la página se muestra completa y estática.
- **Movimiento reducido:** si el sistema tiene activado "reducir movimiento", no hay secciones fijadas ni scroll animado; todo queda visible.
- **safe(fn):** cada bloque de animación está protegido; si uno falla, el resto sigue funcionando.
- **Intro:** es CSS puro (empieza con el primer pintado) y la ventana nace donde va la barra del menú.
- **Donut 3D:** three.js se descarga solo cuando la sección 05 está cerca y solo se dibuja mientras está visible. Si no hay WebGL, se muestra la cuadrícula de logos.
- **Recalcular:** las animaciones solo se recalculan cuando cambia el ancho (girar el teléfono), no el alto. Si cambias de escritorio a celular, la página se recarga sola.

## Cómo actualizar el contenido

Todo el texto está directamente en `index.html`, sección por sección (busca `id="nombre-de-la-seccion"`).

- **Proyectos:** cada proyecto tiene una tarjeta en la pila (`.card`) y su ficha completa en `#projList` (`.fiche-src`). La galería copia la ficha de ahí. Para agregar uno: copia una `.card` y un `<li class="pl-item">`, cambia los textos y agrega su `id` y `title` al JSON de `#projData`. Captura: `assets/img/proyectos/<id>-480.webp` y `<id>-960.webp` (16:9).
- **Cifras:** el número final va en `data-count` (el contador cuenta desde 0).
- **Paquetes:** precio e "Incluye" en cada `.fpanel`.
- **Preguntas:** cada pregunta es un `.faq-it`; la respuesta va en `.faq-a p`.

## Imágenes y contenido propuesto (7 dic 2026)

- **Proceso:** cinco ilustraciones propias en `assets/img/proceso-01.webp` … `proceso-05.webp` (900 × 1200), con la misma paleta del sitio. Para cambiarlas por fotos, reemplaza los archivos con el mismo nombre y tamaño.
- **Enfoque:** `assets/img/codigo-campo.webp` (1600 × 900): código a la izquierda y fibras ópticas que llegan a un nodo de red a la derecha.
- **Paquetes:** el contenido de cada paquete es una propuesta; ajústalo en cada `.fp-inc` si cambias lo que ofreces.
- **Preguntas 03 y 07:** plazos (1–2, 2–3 y 3–6 semanas según el paquete) y forma de pago (50 % de anticipo y 50 % al entregar), también como propuesta.

## Publicar

Sube los cambios a este repositorio (`git push`) y Vercel vuelve a publicar automáticamente.

## Probado

Chromium con Playwright en 1920, 1440, 1366, 1280, tablet 820 y celulares de 390 y 360 px: sin errores en consola, sin desplazamiento horizontal, menú y salto con ventana, galería (teclado, Esc, clic fuera, bloqueo de scroll), pestañas con flechas, FAQ (hover y acordeón), formulario (validación, correo y WhatsApp), versión sin GSAP, movimiento reducido y entrada directa con `#seccion`.
