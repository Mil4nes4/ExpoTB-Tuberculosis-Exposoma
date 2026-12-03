# ExpoTB web

Interfaz en español para explorar el exposoma, estimar la incidencia de TB, comparar modelos y consultar SHAP. FastAPI sigue sirviendo los datos y realizando todos los cálculos de inferencia. Streamlit conserva su punto de entrada en `app/Inicio.py`.

## Instalación y ejecución

Usa Node 22 LTS y pnpm 10.11.0. En Windows, mantén el repositorio y los directorios de caché en D. Desde `web/`:

```powershell
$env:COREPACK_HOME = 'D:/Cursos/TG EXPOTB/.cache/corepack'
$env:npm_config_cache = 'D:/Cursos/TG EXPOTB/.cache/npm'
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:/Cursos/TG EXPOTB/.cache/playwright'
$env:TEMP = (New-Item -ItemType Directory -Force 'D:/Cursos/TG EXPOTB/.cache/playwright-tmp').FullName
$env:TMP = $env:TEMP
corepack pnpm@10.11.0 install --store-dir 'D:/Cursos/TG EXPOTB/.cache/pnpm-store'
```

Desde la raíz del repositorio, inicia FastAPI con el entorno Python existente en D:

```powershell
.\.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Usa los artefactos existentes en `models/` y el conjunto `data/processed/expotb.csv`. Si faltan, el README de la raíz explica cómo preparar los datos y entrenar los modelos. Después, desde `web/`, ejecuta `corepack pnpm@10.11.0 dev` y abre `http://localhost:3000`.

| Variable              | Valor por defecto       | Uso                                                                     |
| --------------------- | ----------------------- | ----------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | Origen de la API visible desde el navegador. Se fija al compilar.       |
| `EXPOTB_API_URL`      | `http://127.0.0.1:8000` | Origen de la API que usa el asistente. En Compose es `http://api:8000`. |
| `DEEPSEEK_API_KEY`    | Vacío                   | Credencial exclusiva del servidor Next.js.                              |
| `EXPOTB_CHAT_MODEL`   | `deepseek-flash`        | Identificador del modelo DeepSeek.                                      |
| `EXPOTB_WEB_ORIGIN`   | `http://localhost:3000` | Orígenes exactos autorizados por CORS en FastAPI, separados por comas.  |

La plantilla `.env.example` contiene las variables de Next.js. Configura valores locales en `web/.env.local` o en el entorno del proceso. Define `EXPOTB_WEB_ORIGIN` en el proceso que ejecuta FastAPI.

### Contenedores

Con Docker disponible y los artefactos entrenados en sus directorios habituales, ejecuta desde la raíz:

```powershell
docker compose --env-file web/.env.example up --build
```

Estado de la validación (30/11/2026): la imagen de contenedores todavía no se construyó con un motor de Docker (el equipo de desarrollo tiene Docker Desktop instalado pero sin arrancar). Se reprodujeron los pasos de cada Dockerfile en carpetas limpias: la API arranca y responde `/health` y `/metrics` con `pip install -r requirements.txt` y solo los archivos que copia la imagen (`requirements.txt`, `pyproject.toml`, `README.md`, `src/`, `api/`) más los modelos y `data/processed` montados; la web instala con `pnpm install --frozen-lockfile` y compila con `NEXT_OUTPUT=standalone`. Lo que sigue sin probarse es el empaquetado `standalone` (necesita enlaces simbólicos, que Windows bloquea), la compilación en Node 22 (se probó con Node 24), las imágenes base y el arranque conjunto con `docker compose`. Además, `requirements.txt` incluye Streamlit, Plotly y pytest, que la API no necesita; un archivo de dependencias solo para la API reduciría el tamaño de la imagen.

Compose monta el dataset y los modelos en modo de solo lectura. Los dos puertos se publican en loopback. Si usas otro origen web, ajusta `EXPOTB_WEB_ORIGIN`. Si el navegador accede a FastAPI por otra URL, cambia `NEXT_PUBLIC_API_URL` y recompila.

## Arquitectura

- **App Router** renderiza las cabeceras y la estructura. TanStack Query comparte caché entre páginas y vuelve a intentar errores transitorios. `openapi-fetch` consume el contrato generado y Zod valida las respuestas de la API, cuyos esquemas de éxito están vacíos en OpenAPI.
- **Escenarios** usa Zustand para compartir el escenario y su referencia entre módulos durante la sesión. nuqs guarda país, año, pestaña y los seis valores del escenario activo en la URL. El enlace comparte ese escenario activo. La referencia fijada permanece en la sesión.
- **Visualización** usa módulos de ECharts cargados bajo demanda. La información del mapa y de los gráficos se puede consultar mediante selectores, tablas y resúmenes. El GeoJSON local se simplificó a partir de Natural Earth 1:110m (v5.1.2, dominio público). El script `scripts/prepare-map.mjs` lo reproduce a partir de `ne_110m_admin_0_countries.geojson`. Las fuentes locales usan SIL Open Font License.
- **Interacción** usa Tailwind CSS 4 y componentes de estilo shadcn/ui sobre Radix para pestañas, controles deslizantes y diálogo. Motion respeta la preferencia de movimiento reducido. TanStack Table ordena, filtra, pagina y descarga todas las filas del resultado filtrado, con valores sin redondear.
- **Asistente** usa `/api/chat` para transmitir respuestas de DeepSeek. Sus herramientas consultan el país y año, estiman con FastAPI y cambian el último escenario del asistente. Conserva los valores nulos del dato histórico para que FastAPI aplique la imputación habitual. La credencial vive en el entorno del servidor.

## Verificación

Inicia primero FastAPI en el puerto 8000.

| Comando en `web/`                       | Verificación                                                                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm api:generate`                     | Regenera `lib/api.generated.ts` desde el OpenAPI local.                                                                                        |
| `pnpm api:check`                        | Falla si el archivo generado difiere del OpenAPI local.                                                                                        |
| `pnpm lint`                             | ESLint.                                                                                                                                        |
| `pnpm typecheck`                        | TypeScript estricto con `noUncheckedIndexedAccess`.                                                                                            |
| `pnpm test`                             | Vitest, Testing Library y mocks HTTP con MSW.                                                                                                  |
| `pnpm build`                            | Compilación de producción.                                                                                                                     |
| `pnpm exec playwright install chromium` | Instala Chromium en `PLAYWRIGHT_BROWSERS_PATH`.                                                                                                |
| `pnpm test:e2e`                         | Pruebas contra FastAPI local en las cinco páginas, en escritorio y móvil, con axe. Arranca `pnpm start` si el puerto está libre.               |
| `pnpm test:lighthouse`                  | Audita las cinco páginas sobre `pnpm start` y falla si rendimiento o accesibilidad quedan por debajo de 90. Guarda informes en `.lighthouse/`. |

Lighthouse requiere Chrome o Chromium disponible en `CHROME_PATH`. Ejecuta el análisis con la API local sirviendo los artefactos reales.

## Diseño de la interfaz

La web tiene un diseño propio, distinto del de Streamlit: base clara con tonos cálidos, encabezado con menú ampliado (que se compacta al bajar y pasa a pantalla completa en móvil), portada con fotografía y una sección del exposoma animada que sigue el scroll. Todos los efectos respetan `prefers-reduced-motion`.

- `components/site-header.tsx` y `components/site-footer.tsx`: encabezado y pie. La estructura del menú está en `lib/nav.ts`.
- `components/home-hero.tsx`, `home-parts.tsx` y `exposome-section.tsx`: portada, mapa que se enciende país por país, ideas clave con los datos de la API y exposoma. `app/exposoma/` es la página que explica el exposoma.
- `app/tema.css` contiene el diseño nuevo; `app/streamlit-tokens.css` y `app/globals.css` conservan los tokens y los estilos de las páginas de análisis.
- Las fotografías están en `public/img/` con licencias Creative Commons de Wikimedia Commons. Autoría, licencia y cambios en `public/img/CREDITOS.md`; cada foto muestra su crédito en la página. Las licencias CC BY-SA obligan a mantener la misma licencia en las versiones modificadas: conviene revisarlas antes de publicar.

## Comparación visual con Streamlit (diseño anterior)

La maqueta compartida se deriva de `app/ui.py`, `app/Inicio.py`, `app/pages/` y el tema de Streamlit. `app/streamlit-tokens.css` contiene los estilos de referencia adaptados a React y `lib/visual.ts` registra la navegación y los símbolos Material. Los componentes web conservan Next.js, Tailwind, Radix y ECharts.

Para reproducir la evidencia, inicia la API en 8000, Streamlit en 8501 y la compilación web de producción en 3000. Ejecuta estos comandos desde `web/` con Chrome instalado:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:/Cursos/TG EXPOTB/.cache/playwright'
node scripts/capture-parity.mjs streamlit
node scripts/capture-parity.mjs web
node scripts/compare-parity.mjs
```

Se capturan doce vistas a 1440 px de ancho, incluidas las tres pestañas de Explorador, las cinco de Comparación y las dos de SHAP. Predicción y SHAP local usan Perú 2019. Las capturas completas de Streamlit quedan en `figuras/referencia_streamlit/`. `figuras/paridad_web/` contiene la captura web, el par lado a lado, la diferencia de Pixelmatch y `mediciones.json` por vista. La métrica usa umbral 0.1 y cuenta también la diferencia de altura.

### Diferencias observables

- ECharts y Plotly dibujan con distintas geometrías, escalas, márgenes y etiquetas. El mapa web usa polígonos Natural Earth locales, con menos detalle en algunas costas e islas.
- Las tablas web son HTML, con orden, filtro y paginación. El selector de países y los radios usan controles web nativos, con diferencias en las flechas y el menú desplegado.
- Los textos cortos de dimensión de Predicción usan tonos ajustados para contraste AA. Las tarjetas del Inicio conservan los cuatro tonos originales.
- Compartir escenario y el mapa de calor de errores siguen disponibles como controles propios de la web. En móvil, el menú abre una pantalla completa con los módulos.
- El asistente web conserva el lanzador y el diálogo y presenta la respuesta de DeepSeek por streaming.

La comparación final registró entre **4,31 % y 7,84 %** de píxeles distintos. Las vistas con mayor diferencia son Aleatorio (7,84 %), Líneas base y errores (7,55 %) y Temporal (7,46 %). Inicio registró 5,44 % y Predicción con Perú 2019, 5,37 %.
