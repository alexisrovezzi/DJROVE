# Music Compass

Prototipo de extensión para Chrome que conecta una sesión de YouTube Music con una conversación de ChatGPT. El historial, la intención y la URL del chat se guardan en el almacenamiento local de la extensión.

## Instalar en Chrome

Descargá **DJROVE-`versión`-`commit`.zip** desde [Versiones publicadas](https://github.com/alexisrovezzi/DJROVE/releases) y descomprimilo. También podés usar un checkout del repositorio.

1. Abrí `chrome://extensions` y activá **Modo desarrollador**.
2. Elegí **Cargar descomprimida** y seleccioná esta carpeta.
3. Abrí YouTube Music. Si ya estaba abierto, recargá esa pestaña para activar el detector.
4. En YouTube Music, pulsá el botón flotante **Music Compass**, encima de la barra de reproducción. El mismo panel también está disponible desde el menú de extensiones del navegador.

## Probar una sesión

1. Reproducí un tema en YouTube Music. Abrí Music Compass y verificá el título y artista. Después de unos 15 segundos de reproducción observada, verificá que el tema aparezca en el historial. Saltá otro tema al comienzo y comprobá que no se agregue.
2. Escribí una intención musical y pulsá **Copiar prompt y abrir chat** para generar y copiar el texto. Si querés revisarlo antes, abrí **Editar prompt** con el ícono del lápiz. Pegalo y envialo manualmente en ChatGPT.
3. Cuando el chat nuevo tenga su propia URL, Music Compass lo vincula automáticamente. Si querés usar otra conversación, pulsá el ícono de enlace y pegá su URL.
4. En ChatGPT, copiá el título y artista de una recomendación. Abrí el botón flotante **Music Compass**, pegá el texto en **Buscar tema en YouTube Music** y pulsá la flecha. La extensión busca en la pestaña de YouTube Music de la sesión. Si no encuentra una pestaña conectada, abre una nueva.
   Junto a cada resultado reproducible de YouTube Music, los accesos de Music Compass permiten usar **Reproducir a continuación** o **Añadir a la cola** desde la versión que elegiste.
5. Reproducí otro tema y generá un prompt nuevo. **Copiar prompt y abrir chat** vuelve a la pestaña vinculada. Si cerraste esa pestaña, recupera la conversación por su URL.

En el panel de ChatGPT, **Pegar último prompt** agrega al cuadro del mensaje el texto guardado al usar **Copiar prompt y abrir chat**. Si ya había un borrador, el prompt se agrega debajo. Revisalo y envialo cuando quieras. **Copiar último prompt** también está disponible para recuperar el texto en el portapapeles.

Para dictar la intención, pulsá una vez el micrófono junto al campo, hablá y pulsalo de nuevo para terminar. El texto se agrega al campo y queda listo para editar. Si el navegador pide acceso al micrófono, podés concederlo para usar su servicio de reconocimiento. Según el navegador, ese servicio puede procesar el audio en línea. Music Compass no guarda una grabación. Si el dictado del navegador no funciona, poné el cursor en el campo y usá **Windows + H**.

Si querés llegar a un tema puntual, escribilo o dictalo en ese mismo campo. Por ejemplo, «Quiero llegar a Pose de Daddy Yankee sin que se sienta brusco». El prompt pide una cantidad flexible de temas puente desde la canción actual y deja el tema elegido al final.

El historial conserva hasta 100 reproducciones y el prompt incluye las 15 más recientes. Desplegá **Historial de la sesión** para ver la papelera. **Vaciar historial** pide confirmación y conserva el vínculo al chat. El detector se basa en el reproductor visible de YouTube Music. Los cambios de interfaz y las pausas del navegador en pestañas en segundo plano pueden afectar la detección.

Esta versión incluye una sesión activa y consulta manual. La lectura de la cola, las sesiones independientes, los temas pendientes y los controles integrados en ChatGPT quedan para etapas posteriores.

## Pruebas locales

Ejecutá `node --test` desde esta carpeta. Las pruebas simulan el reproductor y verifican la generación del prompt, el vínculo a la conversación, el historial y la URL de búsqueda.

## Actualizar Music Compass

1. En el panel, desplegá **Actualizaciones** para ver la versión y el commit instalado. **Buscar novedades** consulta GitHub en el momento. Al abrir el panel, la consulta automática reutiliza el resultado de la última hora.
2. Descargá el ZIP y actualizá los archivos en la misma carpeta que cargaste en el navegador. Mantené la ruta de la instalación para conservar sus datos locales. Si usás Git, actualizá tu checkout con `git pull` y ejecutá `node scripts/package.mjs --metadata` desde un checkout limpio.
3. En `chrome://extensions` o `edge://extensions`, pulsá **Volver a cargar** en Music Compass. Después recargá las pestañas de YouTube Music y ChatGPT.

Cada push a `main` ejecuta las pruebas y publica un ZIP de desarrollo cuando pasan. La etiqueta `dev-<commit>` permite identificar compilaciones que comparten número de versión. El panel avisa cuando el paquete publicado desciende del commit instalado. La consulta a GitHub solo usa identificadores públicos del repositorio y de los commits. La instalación sigue siendo manual.
