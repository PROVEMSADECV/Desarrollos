# TimeWork Remoto - Reloj Checador Digital

Aplicación web (lista para GitHub Pages) para registrar asistencia con:

- **Geolocalización** (latitud, longitud, precisión y enlace a mapa)
- **Fotografía** (captura desde la cámara al registrar)
- **Hora de entrada**
- **Hora de salida**
- **Inicio de comida**
- **Fin de comida**
- **Inicio de pausa (tiempos muertos)**
- **Fin de pausa**
- **Modo sin conexión**: si no hay internet, los registros se guardan en el dispositivo y se sincronizan automáticamente cuando vuelve la conexión
- **Almacenamiento en Google Sheets** mediante Google Apps Script

## Estructura del proyecto

```text
.
├── index.html      # Interfaz de la app (publicar en GitHub Pages)
├── styles.css      # Estilos
├── app.js          # Lógica: reloj, cámara, GPS, offline, sincronización
├── sw.js           # Service Worker para funcionar sin conexión
├── manifest.json   # Manifest PWA
├── icon.svg        # Ícono
├── Code.gs         # Script para Google Apps Script (Google Sheets + Drive)
└── README.md
```

## 1) Configurar Google Sheets + Apps Script

1. Crea una nueva **Google Sheet** (por ejemplo: `Reloj Checador`).
2. Abre **Extensiones > Apps Script**.
3. Crea/abre el archivo `Code.gs` y pega el contenido de [`Code.gs`](./Code.gs) de este proyecto.
4. (Opcional) Ajusta estas variables al inicio de `Code.gs`:
   - `SHEET_NAME` (nombre de la hoja)
   - `DRIVE_FOLDER_NAME` (carpeta donde se guardan las fotos)
   - `TIMEZONE` (zona horaria, ej. `America/Mexico_City`)
5. Guarda y ejecuta manualmente la función **`setup()`** una vez para autorizar permisos (Sheets/Drive).
6. Haz clic en **Implementar > Nueva implementación**.
   - Tipo: **Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona** (recomendado para que la web app pueda enviar registros sin inicio de sesión adicional)
7. Copia la **URL de la aplicación web** (termina en `/exec`).

> Nota: si tu organización restringe el acceso "Cualquier persona", usa la opción disponible en tu dominio. La app debe poder hacer `POST` a esa URL.

## 2) Configurar la web app

Abre `app.js` y pega tu URL de Apps Script en:

```js
var CONFIG = {
  SCRIPT_URL: 'https://script.google.com/macros/s/TU_DEPLOY_ID/exec',
  // ...
};
```

Guarda los cambios.

## 3) Publicar en GitHub Pages

1. Sube estos archivos a un repositorio de GitHub (rama `main`).
2. En GitHub, ve a **Settings > Pages**.
3. En **Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: `main` / carpeta `/ (root)`
4. Guarda. GitHub publicará la app en una URL como:
   `https://tu-usuario.github.io/tu-repo/`

## 4) Uso

1. Abre la URL de la app (en móvil o escritorio).
2. Ingresa **ID de empleado** y **nombre** (se guardan en el dispositivo).
3. Permite permisos de **ubicación** y **cámara** cuando el navegador lo solicite.
4. Presiona el botón del movimiento que deseas registrar:
   - Entrada
   - Salida
   - Inicio de comida
   - Fin de comida
   - Inicio de pausa
   - Fin de pausa
5. La app guardará la hora, la ubicación y la foto, y enviará el registro a Google Sheets.

### Modo sin conexión
- Si no hay internet, el registro se guarda localmente en el dispositivo (queda como **Pendiente**).
- Cuando la conexión vuelve, la app intenta sincronizar automáticamente.
- También puedes usar el botón **Sincronizar**.

## 5) Datos que se guardan en Google Sheets

Cada registro guarda:

- ID de registro
- Fecha/hora (ISO)
- Fecha y hora (separadas)
- Zona horaria
- ID de empleado
- Nombre
- Acción (clave y etiqueta)
- Latitud / Longitud / Precisión
- Enlace a Google Maps
- URL de la foto (guardada en Google Drive)
- User Agent / origen
- Fecha/hora de recepción en servidor

## Notas importantes

- **HTTPS requerido**: la cámara y la geolocalización funcionan en contextos seguros (HTTPS) o en `localhost`. GitHub Pages usa HTTPS, por lo que es compatible.
- **Permisos del navegador**: el usuario debe aceptar permisos de cámara y ubicación.
- **Privacidad**: las fotos se suben a Google Drive en la cuenta que despliega el Apps Script. Ajusta la configuración de compartición según tus políticas.
- **Límite de fotos**: las fotos se envían como Data URL (base64) al Apps Script. La app las comprime para reducir tamaño.
- **Sin backend propio**: todo funciona con archivos estáticos + Google Apps Script.

## Solución de problemas

- **No sincroniza**: verifica que `CONFIG.SCRIPT_URL` en `app.js` tenga la URL correcta (`/exec`).
- **Error de permisos al ejecutar `setup()`**: acepta los permisos solicitados por Google.
- **No guarda fotos**: confirma que autorizaste Drive al ejecutar `setup()` y que el despliegue está actualizado.
- **No aparece la ubicación**: revisa permisos del navegador/sistema y que el GPS esté activo.
- **Cambios en Code.gs no se reflejan**: crea una **nueva implementación** o actualiza la implementación existente y usa la URL vigente.
