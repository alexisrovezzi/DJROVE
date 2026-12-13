# Music Compass

Music Compass es una extensión para **Microsoft Edge y Google Chrome** que conecta una sesión de YouTube Music con una conversación de ChatGPT. Te ayuda a pasar de la canción que está sonando al estilo, artista o tema que querés escuchar después. Vos elegís qué consultar, qué recomendación buscar y qué agregar a la cola.

Creado por **Alexis Rovezzi**, con OpenAI Codex.

[Descargar la extensión desde GitHub Releases](https://github.com/alexisrovezzi/DJROVE/releases)

## Cómo funciona

| En YouTube Music | En ChatGPT |
| --- | --- |
| Ves el tema actual y el historial de escucha. Escribís o dictás un rumbo musical y generás un prompt con ese contexto. | Pegás el último prompt en el cuadro del mensaje con un clic, lo revisás y lo enviás. También podés copiarlo al portapapeles. |
| Recibís la búsqueda en la pestaña de tu sesión. Junto a los resultados podés programar la versión que elegiste o añadirla a la cola. | Copiás manualmente el título y artista de una recomendación y los pegás en el buscador de Music Compass. |

![Propuesta de diseño del panel flotante de Music Compass](https://raw.githubusercontent.com/alexisrovezzi/DJROVE/47955a341bf59c86b3e02c7d0592894173650090/design/music-compass-panel.png)

*Boceto del panel flotante. Los controles y su distribución pueden variar en la versión instalada.*

## Instalar en Edge o Chrome

1. Descargá el archivo `DJROVE-<versión>-<commit>.zip` de [Versiones publicadas](https://github.com/alexisrovezzi/DJROVE/releases) y descomprimilo en una carpeta que puedas conservar. Elegí el ZIP adjunto a la publicación para que la extensión reconozca el commit instalado.
2. Abrí `edge://extensions` en Edge o `chrome://extensions` en Chrome y activá **Modo desarrollador**.
3. Elegí **Cargar descomprimida** y seleccioná la carpeta que contiene `manifest.json`.
4. Abrí YouTube Music y ChatGPT. Si ya estaban abiertos, recargá las pestañas. El botón flotante **Music Compass** aparece abajo a la derecha en ambos sitios.

## Usar una sesión

1. **Escuchá un tema.** En YouTube Music, abrí **Music Compass** para ver el título, el artista y el historial. El historial registra un tema después de unos 15 segundos de reproducción observada, de modo que los saltos breves normalmente quedan afuera.
2. **Marcá el rumbo.** Escribí qué querés escuchar después. También podés pulsar el micrófono una vez para empezar a dictar y otra para terminar. Con el lápiz podés revisar o ajustar el prompt antes de copiarlo.
3. **Consultá a ChatGPT.** Pulsá **Copiar prompt y abrir chat**. En el panel de ChatGPT, usá **Pegar último prompt** para colocarlo en el cuadro del mensaje. Si ya había un borrador, lo agrega debajo. El ícono de copiar vuelve a poner el texto en el portapapeles. Revisá el mensaje y envialo cuando quieras.
4. **Seguí en la misma conversación.** Después de la primera consulta, Music Compass guarda el vínculo cuando el chat obtiene su propia URL. En consultas posteriores vuelve a esa pestaña o reabre la conversación si la cerraste. Para elegir otra, pulsá el ícono de enlace en YouTube Music y pegá su URL.
5. **Volvé con una recomendación.** Copiá el título y artista de la opción que elegiste. En Music Compass, pegalo en **Buscar tema en YouTube Music** y pulsá la flecha. La extensión busca en la pestaña de música de la sesión. Si no encuentra una pestaña conectada, abre una nueva.
6. **Elegí la versión.** En los resultados, usá **Reproducir a continuación** para programarla como próximo tema o **Añadir a la cola** para agregarla. La tarjeta destacada muestra ambos nombres. En las demás filas aparecen como íconos con su nombre al pasar el cursor.

### Llegar a una canción puntual

Podés escribir o dictar: «Quiero llegar a *Pose* de Daddy Yankee sin que el cambio se sienta brusco». El prompt pide una secuencia gradual desde el tema que está sonando, con tantos temas puente como hagan falta y la canción elegida al final. ChatGPT explica brevemente qué conecta cada tema con el anterior.

### Administrar el historial

Abrí **Historial de la sesión** para ver los temas registrados. Music Compass guarda hasta 100 reproducciones y usa las últimas 15 para generar el prompt. La papelera **Vaciar historial** pide confirmación y conserva el vínculo al chat.

## Actualizar Music Compass

1. Pulsá el ícono de información junto a **Music Compass** para ver los créditos, la versión y el commit instalado, si está disponible. **Buscar novedades** consulta GitHub en el momento. Un punto verde en el ícono indica que hay un paquete más reciente.
2. Si hay un paquete más reciente, descargá el ZIP y extraé los archivos en la misma carpeta que ya está cargada en el navegador. Mantener esa instalación y su ruta permite conservar el historial y el chat vinculado.
3. Guardá los borradores que estés editando. En `edge://extensions` o `chrome://extensions`, pulsá **Volver a cargar** en Music Compass y recargá las pestañas de YouTube Music y ChatGPT.

Las publicaciones de desarrollo pueden compartir versión. El commit identifica cada paquete y permite determinar si una publicación es posterior a la instalación. El botón de descarga entrega el ZIP para que lo instales manualmente.

## Datos y alcance

- Music Compass guarda en el almacenamiento local de la extensión el historial, la intención, el último prompt y el vínculo al chat. Al abrir ChatGPT podés revisar el texto antes de enviarlo.
- El reconocimiento de voz usa el servicio del navegador, que puede procesar audio en línea. La extensión conserva el texto dictado en el campo y no crea una grabación.
- La consulta de actualizaciones envía a GitHub identificadores públicos del repositorio y los commits comparados. El historial y el prompt quedan fuera de esa solicitud.
- La extensión trabaja con una sesión musical activa. El registro depende del reproductor de la pestaña, por lo que la suspensión del navegador o cambios en YouTube Music pueden afectar la detección. Los accesos de cola usan las acciones que ofrece YouTube Music para la versión seleccionada.

## Si algo falla

| Qué ves | Qué podés hacer |
| --- | --- |
| El botón flotante no aparece o muestra una versión anterior | Volvé a cargar la extensión desde la página de extensiones y luego recargá la pestaña del sitio. |
| La canción actual no aparece o tarda en entrar al historial | Comprobá que el tema figure en el reproductor de YouTube Music y dejalo sonar unos 15 segundos. Volvé a abrir el panel si la pestaña estaba suspendida. |
| El micrófono no transcribe | Verificá el permiso de micrófono de la pestaña. En Windows, también podés poner el cursor en el campo de intención y usar `Windows + H`. |
| **Pegar último prompt** está deshabilitado | Primero generá uno en YouTube Music con **Copiar prompt y abrir chat**. Si ChatGPT cambia su editor y el pegado directo falla, usá el ícono de copiar y pegalo en el cuadro del mensaje. |
| Un botón de cola no encuentra su acción | Cerrá cualquier menú de YouTube Music abierto. Las mismas opciones siguen disponibles en los tres puntos del resultado, cuando ese resultado las admite. |
| **Acerca de Music Compass** no puede identificar el commit instalado | Instalá un ZIP adjunto a una publicación o generá los metadatos desde un checkout limpio. Si falla la consulta, podés abrir **Versiones publicadas** y revisar los ZIP disponibles. |

## Desarrollo y publicación

Necesitás Git y Node.js 24 para ejecutar las pruebas y empaquetar la extensión. El proyecto se carga directamente desde el código fuente con el modo desarrollador del navegador.

```sh
git clone https://github.com/alexisrovezzi/DJROVE.git
cd DJROVE
node --test
node scripts/package.mjs --metadata
node scripts/package.mjs
```

- `node --test` ejecuta pruebas de sesión, dictado, teclado, cola y actualizaciones.
- `node scripts/package.mjs --metadata` registra el commit actual para una instalación cargada desde un checkout limpio. Después de un `git pull`, regenerá los metadatos y recargá la extensión y las pestañas.
- `node scripts/package.mjs` crea en `dist/` el ZIP correspondiente al commit `HEAD`, con los archivos necesarios para instalarlo.
- [El flujo de GitHub Actions](.github/workflows/development-release.yml) ejecuta las pruebas y publica la prerelease `dev-<commit>` con su ZIP tras cada push a `main` que pasa las pruebas.

Para reportar un problema, incluí el navegador, la versión y el commit que muestra **Acerca de Music Compass**, los pasos para reproducirlo y lo que esperabas que ocurriera. [Abrir un issue](https://github.com/alexisrovezzi/DJROVE/issues/new)
