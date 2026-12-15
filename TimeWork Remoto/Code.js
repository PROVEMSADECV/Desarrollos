/**
 * TimeWork Remoto - Google Apps Script (Code.gs)
 * Recibe los registros del reloj checador y los guarda en una hoja de Google Sheets.
 * También guarda la foto en Google Drive (opcional) y devuelve la URL.
 *
 * INSTRUCCIONES:
 * 1. Crea una Google Sheet.
 * 2. Ve a Extensiones > Apps Script.
 * 3. Pega este código en Code.gs (reemplaza el contenido).
 * 4. Ajusta SHEET_NAME y DRIVE_FOLDER_NAME si lo deseas.
 * 5. Ejecuta manualmente la función setup() una vez para autorizar permisos.
 * 6. Implementa > Nueva implementación > Tipo: Aplicación web
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier persona (o "Cualquier persona con cuenta de Google" según tu caso)
 * 7. Copia la URL de la aplicación web (termina en /exec) y pégala en app.js en CONFIG.SCRIPT_URL.
 */

var SHEET_NAME = 'Registros';
var DRIVE_FOLDER_NAME = 'TimeWork_Fotos';
var TIMEZONE = 'America/Mexico_City'; // Ajusta a tu zona horaria

var HEADERS = [
  'ID',
  'Fecha/Hora (ISO)',
  'Fecha',
  'Hora',
  'Zona horaria',
  'ID Empleado',
  'Nombre',
  'Acción',
  'Acción (etiqueta)',
  'Latitud',
  'Longitud',
  'Precisión (m)',
  'Mapa',
  'Foto (URL)',
  'User Agent',
  'Origen',
  'Recibido en servidor'
];

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  // Escribir encabezados si la hoja está vacía
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, HEADERS.length);
  }
  // Crear carpeta de fotos si no existe (para forzar permiso de Drive)
  getOrCreateFolder_(DRIVE_FOLDER_NAME);
  return 'OK';
}

function doPost(e) {
  try {
    var payload = parsePayload_(e);
    if (!payload) {
      return jsonResponse_({ ok: false, error: 'NO_PAYLOAD' });
    }

    // Soporte para acción de prueba
    if (payload.action === 'ping') {
      return jsonResponse_({ ok: true, message: 'pong' });
    }

    var result = saveRecord_(payload);
    return jsonResponse_({ ok: true, saved: true, row: result.row, photoUrl: result.photoUrl || '' });

  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doGet(e) {
  // Endpoint simple para verificar que el despliegue está activo
  return jsonResponse_({ ok: true, service: 'TimeWork Reloj Checador', time: new Date().toISOString() });
}

function parsePayload_(e) {
  if (!e) return null;
  // e.postData.contents contiene el cuerpo
  if (e.postData && e.postData.contents) {
    var text = e.postData.contents;
    try {
      return JSON.parse(text);
    } catch (err) {
      // Intentar parsear como form-urlencoded
      return e.parameter || null;
    }
  }
  // Fallback: parámetros
  if (e.parameter && Object.keys(e.parameter).length > 0) {
    return e.parameter;
  }
  return null;
}

function saveRecord_(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    setup();
    sheet = ss.getSheetByName(SHEET_NAME);
  }

  var timestamp = payload.timestamp || '';
  var dateObj = parseDate_(timestamp);
  var dateStr = dateObj ? Utilities.formatDate(dateObj, TIMEZONE, 'yyyy-MM-dd') : '';
  var timeStr = dateObj ? Utilities.formatDate(dateObj, TIMEZONE, 'HH:mm:ss') : '';

  var photoUrl = '';
  if (payload.photoDataUrl && typeof payload.photoDataUrl === 'string' && payload.photoDataUrl.indexOf('data:image') === 0) {
    try {
      photoUrl = savePhoto_(payload.photoDataUrl, payload);
    } catch (err) {
      photoUrl = 'ERROR_FOTO: ' + String(err && err.message ? err.message : err);
    }
  }

  var lat = toNumberOrBlank_(payload.latitude);
  var lng = toNumberOrBlank_(payload.longitude);
  var accuracy = toNumberOrBlank_(payload.accuracy);
  var mapsUrl = payload.mapsUrl || ((lat !== '' && lng !== '') ? ('https://www.google.com/maps?q=' + lat + ',' + lng) : '');

  var row = [
    payload.id || '',
    timestamp,
    dateStr,
    timeStr,
    payload.timezone || TIMEZONE,
    payload.employeeId || '',
    payload.employeeName || '',
    payload.action || '',
    payload.actionLabel || '',
    lat,
    lng,
    accuracy,
    mapsUrl,
    photoUrl,
    payload.userAgent || '',
    payload.source || '',
    Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss')
  ];

  // Evitar duplicados por ID (si el cliente reintenta)
  var existingRow = findRowById_(sheet, payload.id);
  if (existingRow > 0) {
    sheet.getRange(existingRow, 1, 1, row.length).setValues([row]);
    return { row: existingRow, photoUrl: photoUrl, updated: true };
  }

  sheet.appendRow(row);
  var newRow = sheet.getLastRow();
  return { row: newRow, photoUrl: photoUrl, updated: false };
}

function findRowById_(sheet, id) {
  if (!id) return -1;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  // Buscar en columna A (ID) - limitado a últimas 2000 filas por rendimiento
  var start = Math.max(2, lastRow - 2000 + 1);
  var count = lastRow - start + 1;
  var values = sheet.getRange(start, 1, count, 1).getValues();
  for (var i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0]) === String(id)) {
      return start + i;
    }
  }
  return -1;
}

function savePhoto_(dataUrl, payload) {
  var folder = getOrCreateFolder_(DRIVE_FOLDER_NAME);
  var matches = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!matches) {
    throw new Error('Formato de imagen inválido');
  }
  var mimeType = matches[1];
  var base64 = matches[2];
  var ext = mimeType.split('/')[1] || 'jpg';
  if (ext === 'jpeg') ext = 'jpg';

  var safeName = String(payload.employeeId || 'empleado').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  var safeAction = String(payload.action || 'registro').replace(/[^a-zA-Z0-9_-]/g, '_');
  var dateObj = parseDate_(payload.timestamp) || new Date();
  var stamp = Utilities.formatDate(dateObj, TIMEZONE, 'yyyyMMdd_HHmmss');
  var fileName = stamp + '_' + safeName + '_' + safeAction + '.' + ext;

  var bytes = Utilities.base64Decode(base64);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var file = folder.createFile(blob);

  // Hacer el archivo accesible por enlace (opcional; comenta si no lo deseas)
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    // Si la política del dominio no lo permite, dejamos el archivo privado
  }

  return file.getUrl();
}

function getOrCreateFolder_(name) {
  var folders = DriveApp.getFoldersByName(name);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(name);
}

function parseDate_(value) {
  if (!value) return null;
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return isNaN(value.getTime()) ? null : value;
  }
  var d = new Date(value);
  if (!isNaN(d.getTime())) return d;
  return null;
}

function toNumberOrBlank_(v) {
  if (v === null || v === undefined || v === '') return '';
  var n = Number(v);
  return isNaN(n) ? '' : n;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
