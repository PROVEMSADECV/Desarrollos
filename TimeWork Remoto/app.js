/**
 * TimeWork Remoto - Reloj Checador
 * Registro de asistencia con geolocalización, fotografía y soporte offline.
 * Los registros se guardan localmente y se sincronizan con Google Apps Script.
 */
(function () {
  'use strict';

  // ============================================================
  // CONFIGURACIÓN
  // ============================================================
  // Pega aquí la URL de tu Web App de Google Apps Script (termina en /exec)
  // Ejemplo: 'https://script.google.com/macros/s/AKfycbx_bRapuDXL6YobIsOcvGOHTyxfWMX08jzOHRzTK8Ztlk_9xsVetBUxbmDNJtr7HUuz/exec'
  var CONFIG = {
    SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbx_bRapuDXL6YobIsOcvGOHTyxfWMX08jzOHRzTK8Ztlk_9xsVetBUxbmDNJtr7HUuz/exec', // <-- REEMPLAZA ESTO con tu URL de Apps Script
    STORAGE_KEY_RECORDS: 'timework_records_v1',
    STORAGE_KEY_IDENTITY: 'timework_identity_v1',
    PHOTO_MAX_WIDTH: 960,
    PHOTO_QUALITY: 0.72,
    GEO_TIMEOUT_MS: 12000,
    GEO_MAX_AGE_MS: 60000,
    SYNC_TIMEOUT_MS: 20000,
    MAX_HISTORY: 100
  };

  // ============================================================
  // ESTADO
  // ============================================================
  var state = {
    stream: null,
    lastPhotoDataUrl: null,
    lastLocation: null,
    isSyncing: false,
    isSubmitting: false
  };

  // ============================================================
  // UTILIDADES
  // ============================================================
  function $(id) { return document.getElementById(id); }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function now() { return new Date(); }

  function isoLocal(date) {
    var d = date || now();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function formatTime(date) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '--:--:--';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function formatDateLong(date) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '';
    var days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    var months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return days[d.getDay()] + ', ' + d.getDate() + ' de ' + months[d.getMonth()] + ' de ' + d.getFullYear();
  }

  function formatDateTimeShort(date) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + formatTime(d);
  }

  function uid() {
    return 'rec_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeJsonParse(str, fallback) {
    try { return JSON.parse(str); } catch (e) { return fallback; }
  }

  function toast(message, type) {
    var el = $('toast');
    el.textContent = message;
    el.className = 'toast show ' + (type || 'info');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      el.classList.remove('show');
    }, 3400);
  }

  function showLoading(show, text) {
    var overlay = $('loadingOverlay');
    $('loadingText').textContent = text || 'Procesando registro...';
    overlay.classList.toggle('hidden', !show);
    overlay.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  function actionLabel(action) {
    var map = {
      'entrada': 'Entrada',
      'salida': 'Salida',
      'inicio_comida': 'Inicio de comida',
      'fin_comida': 'Fin de comida',
      'inicio_pausa': 'Inicio de pausa',
      'fin_pausa': 'Fin de pausa'
    };
    return map[action] || action;
  }

  function actionIcon(action) {
    var map = {
      'entrada': '→',
      'salida': '←',
      'inicio_comida': '☕',
      'fin_comida': '✓',
      'inicio_pausa': '⏸',
      'fin_pausa': '▶'
    };
    return map[action] || '•';
  }

  function isOnline() {
    return navigator.onLine !== false;
  }

  function hasScriptUrl() {
    return typeof CONFIG.SCRIPT_URL === 'string' && CONFIG.SCRIPT_URL.trim().length > 0 && CONFIG.SCRIPT_URL.indexOf('http') === 0;
  }

  // ============================================================
  // ALMACENAMIENTO LOCAL
  // ============================================================
  function loadRecords() {
    var data = safeJsonParse(localStorage.getItem(CONFIG.STORAGE_KEY_RECORDS) || '[]', []);
    return Array.isArray(data) ? data : [];
  }

  function saveRecords(records) {
    // Guardar sin la foto en historial para no saturar localStorage (la foto se guarda solo si está pendiente)
    var trimmed = records.slice(0, CONFIG.MAX_HISTORY);
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY_RECORDS, JSON.stringify(trimmed));
    } catch (e) {
      // Si se llena el storage, quitar fotos de registros sincronizados y reintentar
      trimmed = trimmed.map(function (r) {
        if (r.synced) {
          var copy = Object.assign({}, r);
          copy.photoDataUrl = '';
          return copy;
        }
        return r;
      });
      try {
        localStorage.setItem(CONFIG.STORAGE_KEY_RECORDS, JSON.stringify(trimmed));
      } catch (e2) {
        // Último recurso: conservar solo pendientes y los últimos 30
        var minimal = trimmed.filter(function (r) { return !r.synced; }).concat(
          trimmed.filter(function (r) { return r.synced; }).slice(0, 30).map(function (r) {
            var c = Object.assign({}, r); c.photoDataUrl = ''; return c;
          })
        );
        localStorage.setItem(CONFIG.STORAGE_KEY_RECORDS, JSON.stringify(minimal.slice(0, 60)));
      }
    }
  }

  function addRecord(record) {
    var records = loadRecords();
    records.unshift(record);
    saveRecords(records);
    return records;
  }

  function updateRecord(id, patch) {
    var records = loadRecords();
    var idx = -1;
    for (var i = 0; i < records.length; i++) {
      if (records[i].id === id) { idx = i; break; }
    }
    if (idx === -1) return records;
    records[idx] = Object.assign({}, records[idx], patch);
    saveRecords(records);
    return records;
  }

  function getPendingRecords() {
    return loadRecords().filter(function (r) { return !r.synced; });
  }

  function saveIdentity(identity) {
    localStorage.setItem(CONFIG.STORAGE_KEY_IDENTITY, JSON.stringify(identity));
  }

  function loadIdentity() {
    return safeJsonParse(localStorage.getItem(CONFIG.STORAGE_KEY_IDENTITY) || 'null', null);
  }

  // ============================================================
  // RELOJ
  // ============================================================
  function startClock() {
    function tick() {
      var d = now();
      $('clockTime').textContent = formatTime(d);
      $('clockDate').textContent = formatDateLong(d);
    }
    tick();
    setInterval(tick, 1000);
  }

  // ============================================================
  // IDENTIDAD
  // ============================================================
  function initIdentity() {
    var identity = loadIdentity();
    if (identity) {
      if (identity.employeeId) $('employeeId').value = identity.employeeId;
      if (identity.employeeName) $('employeeName').value = identity.employeeName;
    }

    function persist() {
      saveIdentity({
        employeeId: $('employeeId').value.trim(),
        employeeName: $('employeeName').value.trim()
      });
    }

    $('employeeId').addEventListener('input', persist);
    $('employeeName').addEventListener('input', persist);
  }

  function getIdentity() {
    return {
      employeeId: $('employeeId').value.trim(),
      employeeName: $('employeeName').value.trim()
    };
  }

  function validateIdentity() {
    var id = getIdentity();
    if (!id.employeeId) {
      toast('Ingresa tu ID de empleado.', 'warn');
      $('employeeId').focus();
      return null;
    }
    if (!id.employeeName) {
      toast('Ingresa tu nombre completo.', 'warn');
      $('employeeName').focus();
      return null;
    }
    return id;
  }
  // ============================================================
  // CONEXIÓN
  // ============================================================
  function updateConnectionUI() {
    var pill = $('connectionPill');
    var text = $('connectionText');
    var online = isOnline();
    pill.classList.toggle('online', online);
    pill.classList.toggle('offline', !online);
    text.textContent = online ? 'En línea' : 'Sin conexión';
  }

  function initConnection() {
    updateConnectionUI();
    window.addEventListener('online', function () {
      updateConnectionUI();
      toast('Conexión restaurada. Sincronizando registros pendientes...', 'success');
      syncPending();
    });
    window.addEventListener('offline', function () {
      updateConnectionUI();
      toast('Sin conexión. Los registros se guardarán en este dispositivo.', 'warn');
    });
  }

  // ============================================================
  // CÁMARA Y FOTO
  // ============================================================
  function setCameraStatus(message, level) {
    $('cameraStatusText').textContent = message;
    var dot = $('cameraDot');
    dot.className = 'mini-dot' + (level ? ' ' + level : '');
  }

  function isCameraActive() {
    return !!(state.stream && state.stream.getTracks().some(function (t) { return t.readyState === 'live'; }));
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('Este navegador no soporta acceso a la cámara.', 'warn');
      toast('La cámara no está disponible en este navegador.', 'warn');
      return false;
    }
    try {
      stopCamera();
      var stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false
      });
      state.stream = stream;
      var video = $('video');
      video.srcObject = stream;
      await video.play().catch(function () {});
      $('cameraPlaceholder').classList.add('hidden');
      $('photoPreview').classList.add('hidden');
      video.classList.remove('hidden');
      $('btnCapture').disabled = false;
      $('btnRetake').disabled = true;
      $('btnToggleCameraText').textContent = 'Apagar cámara';
      setCameraStatus('Cámara activa. Toma la foto o se capturará al registrar.', 'ready');
      return true;
    } catch (err) {
      var msg = 'No se pudo acceder a la cámara.';
      if (err && err.name === 'NotAllowedError') msg = 'Permiso de cámara denegado. Puedes registrarte sin foto.';
      else if (err && err.name === 'NotFoundError') msg = 'No se encontró una cámara en este dispositivo.';
      setCameraStatus(msg, 'warn');
      toast(msg, 'warn');
      return false;
    }
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      state.stream = null;
    }
    var video = $('video');
    video.srcObject = null;
    $('btnCapture').disabled = true;
    $('btnToggleCameraText').textContent = 'Activar cámara';
  }

  function capturePhoto() {
    var video = $('video');
    if (!isCameraActive() || !video.videoWidth) {
      return null;
    }
    var canvas = $('photoCanvas');
    var vw = video.videoWidth;
    var vh = video.videoHeight;
    var maxW = CONFIG.PHOTO_MAX_WIDTH;
    var scale = vw > maxW ? maxW / vw : 1;
    var w = Math.round(vw * scale);
    var h = Math.round(vh * scale);
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    // Espejar horizontalmente para que coincida con la vista previa
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();

    var dataUrl = canvas.toDataURL('image/jpeg', CONFIG.PHOTO_QUALITY);
    state.lastPhotoDataUrl = dataUrl;

    var preview = $('photoPreview');
    preview.src = dataUrl;
    preview.classList.remove('hidden');
    video.classList.add('hidden');
    $('btnRetake').disabled = false;
    setCameraStatus('Foto capturada. Lista para el registro.', 'ready');
    return dataUrl;
  }

  function retakePhoto() {
    state.lastPhotoDataUrl = null;
    $('photoPreview').src = '';
    $('photoPreview').classList.add('hidden');
    var video = $('video');
    if (isCameraActive()) {
      video.classList.remove('hidden');
      $('btnRetake').disabled = true;
      setCameraStatus('Cámara activa. Toma la foto o se capturará al registrar.', 'ready');
    } else {
      $('cameraPlaceholder').classList.remove('hidden');
      $('btnRetake').disabled = true;
      setCameraStatus('Foto pendiente para el siguiente registro.', '');
    }
  }

  async function ensurePhotoForRecord() {
    // Si ya hay una foto capturada manualmente, usarla
    if (state.lastPhotoDataUrl) {
      return state.lastPhotoDataUrl;
    }
    // Intentar activar cámara y capturar automáticamente
    if (!isCameraActive()) {
      var started = await startCamera();
      if (!started) return null;
      // Esperar un momento a que el video tenga frames
      await waitForVideo(2500);
    }
    // Pequeña espera para exposición
    await delay(400);
    var photo = capturePhoto();
    return photo;
  }

  function waitForVideo(timeoutMs) {
    return new Promise(function (resolve) {
      var video = $('video');
      if (video.videoWidth && video.videoHeight) { resolve(true); return; }
      var done = false;
      function finish(ok) { if (done) return; done = true; cleanup(); resolve(ok); }
      function check() { if (video.videoWidth && video.videoHeight) finish(true); }
      function cleanup() {
        video.removeEventListener('loadedmetadata', check);
        video.removeEventListener('playing', check);
      }
      video.addEventListener('loadedmetadata', check);
      video.addEventListener('playing', check);
      setTimeout(function () { finish(!!(video.videoWidth && video.videoHeight)); }, timeoutMs);
    });
  }

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // ============================================================
  // GEOLOCALIZACIÓN
  // ============================================================
  function setLocationStatus(message, type) {
    var el = $('locationStatus');
    el.textContent = message;
    el.className = 'location-status' + (type ? ' ' + type : '');
  }

  function updateLocationUI(loc) {
    if (!loc) {
      $('locLat').textContent = '—';
      $('locLng').textContent = '—';
      $('locAcc').textContent = '—';
      $('locMap').innerHTML = 'Sin ubicación';
      return;
    }
    $('locLat').textContent = typeof loc.lat === 'number' ? loc.lat.toFixed(6) : '—';
    $('locLng').textContent = typeof loc.lng === 'number' ? loc.lng.toFixed(6) : '—';
    $('locAcc').textContent = typeof loc.accuracy === 'number' ? Math.round(loc.accuracy) + ' m' : '—';
    if (typeof loc.lat === 'number' && typeof loc.lng === 'number') {
      var url = 'https://www.google.com/maps?q=' + encodeURIComponent(loc.lat + ',' + loc.lng);
      $('locMap').innerHTML = '<a href="' + url + '" target="_blank" rel="noopener noreferrer">Ver en mapa</a>';
    } else {
      $('locMap').innerHTML = 'Sin ubicación';
    }
  }

  function getCurrentLocation() {
    return new Promise(function (resolve) {
      if (!navigator.geolocation) {
        setLocationStatus('La geolocalización no está disponible en este navegador.', 'error');
        resolve(null);
        return;
      }
      setLocationStatus('Obteniendo ubicación...', '');
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          var loc = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: pos.timestamp
          };
          state.lastLocation = loc;
          updateLocationUI(loc);
          setLocationStatus('Ubicación actualizada correctamente.', 'ok');
          resolve(loc);
        },
        function (err) {
          var msg = 'No se pudo obtener la ubicación.';
          if (err.code === err.PERMISSION_DENIED) msg = 'Permiso de ubicación denegado. Actívalo para registrar la geolocalización.';
          else if (err.code === err.POSITION_UNAVAILABLE) msg = 'Ubicación no disponible en este momento.';
          else if (err.code === err.TIMEOUT) msg = 'Se agotó el tiempo para obtener la ubicación.';
          setLocationStatus(msg, 'error');
          // Devolver última ubicación conocida si existe
          resolve(state.lastLocation || null);
        },
        {
          enableHighAccuracy: true,
          timeout: CONFIG.GEO_TIMEOUT_MS,
          maximumAge: CONFIG.GEO_MAX_AGE_MS
        }
      );
    });
  }

  function initLocation() {
    // Intentar obtener ubicación al cargar (pedirá permiso)
    if (navigator.geolocation) {
      getCurrentLocation();
    } else {
      setLocationStatus('Geolocalización no soportada por este navegador.', 'error');
    }
  }

  // ============================================================
  // SINCRONIZACIÓN CON GOOGLE APPS SCRIPT
  // ============================================================
  function buildPayload(record) {
    return {
      id: record.id,
      action: record.action,
      actionLabel: record.actionLabel,
      timestamp: record.timestamp,
      timezone: record.timezone,
      employeeId: record.employeeId,
      employeeName: record.employeeName,
      latitude: record.latitude,
      longitude: record.longitude,
      accuracy: record.accuracy,
      mapsUrl: (record.latitude != null && record.longitude != null)
        ? 'https://www.google.com/maps?q=' + record.latitude + ',' + record.longitude
        : '',
      photoDataUrl: record.photoDataUrl || '',
      userAgent: navigator.userAgent || '',
      source: 'timework-webapp'
    };
  }

  async function sendRecordToServer(record) {
    if (!hasScriptUrl()) {
      return { ok: false, skipped: true, reason: 'NO_SCRIPT_URL' };
    }
    if (!isOnline()) {
      return { ok: false, skipped: true, reason: 'OFFLINE' };
    }

    var payload = buildPayload(record);
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = null;
    if (controller) {
      timer = setTimeout(function () { controller.abort(); }, CONFIG.SYNC_TIMEOUT_MS);
    }

    try {
      // Usamos text/plain para evitar preflight CORS con Apps Script
      var res = await fetch(CONFIG.SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });

      if (timer) clearTimeout(timer);

      // Intentar leer respuesta JSON
      var text = await res.text();
      var data = safeJsonParse(text, null);
      if (res.ok && data && data.ok) {
        return { ok: true, data: data };
      }
      // Apps Script a veces devuelve respuesta opaca en ciertos modos; si el status es 200 lo consideramos ok
      if (res.ok) {
        return { ok: true, data: data || { ok: true } };
      }
      return { ok: false, reason: 'HTTP_' + res.status, detail: text.slice(0, 200) };
    } catch (err) {
      if (timer) clearTimeout(timer);
      // Con no-cors/no response readable, intentar fallback con no-cors
      return { ok: false, reason: (err && err.name === 'AbortError') ? 'TIMEOUT' : 'NETWORK_ERROR', error: err };
    }
  }

  async function syncRecord(record) {
    var result = await sendRecordToServer(record);
    if (result.ok) {
      updateRecord(record.id, { synced: true, syncedAt: isoLocal(), lastError: '' });
      return true;
    }
    if (!result.skipped) {
      updateRecord(record.id, { lastError: result.reason || 'ERROR', lastTryAt: isoLocal() });
    }
    return false;
  }

  async function syncPending() {
    if (state.isSyncing) return;
    if (!hasScriptUrl() || !isOnline()) {
      renderHistory();
      return;
    }
    var pending = getPendingRecords();
    if (pending.length === 0) {
      renderHistory();
      return;
    }

    state.isSyncing = true;
    $('btnSyncNow').disabled = true;
    $('btnSyncNow').textContent = 'Sincronizando...';

    var syncedCount = 0;
    // Sincronizar en orden cronológico (más antiguos primero)
    pending.sort(function (a, b) { return (a.timestamp || '').localeCompare(b.timestamp || ''); });

    for (var i = 0; i < pending.length; i++) {
      if (!isOnline()) break;
      var ok = await syncRecord(pending[i]);
      if (ok) syncedCount++;
    }

    state.isSyncing = false;
    $('btnSyncNow').disabled = false;
    $('btnSyncNow').textContent = 'Sincronizar';
    renderHistory();

    if (syncedCount > 0) {
      toast('Se sincronizaron ' + syncedCount + ' registro(s) pendiente(s).', 'success');
    }
  }
  // ============================================================
  // REGISTRO DE MOVIMIENTO
  // ============================================================
  function setActionButtonsDisabled(disabled) {
    var buttons = document.querySelectorAll('.action-btn[data-action]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].disabled = disabled;
    }
  }

  async function handleAction(action, label) {
    if (state.isSubmitting) return;
    var identity = validateIdentity();
    if (!identity) return;

    state.isSubmitting = true;
    setActionButtonsDisabled(true);
    showLoading(true, 'Registrando ' + (label || action).toLowerCase() + '...');

    try {
      var timestamp = now();
      // Obtener ubicación y foto en paralelo
      var locationPromise = getCurrentLocation();
      var photoPromise = ensurePhotoForRecord();
      var results = await Promise.all([locationPromise, photoPromise]);
      var loc = results[0];
      var photoDataUrl = results[1];

      var record = {
        id: uid(),
        action: action,
        actionLabel: label || actionLabel(action),
        timestamp: isoLocal(timestamp),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
        employeeId: identity.employeeId,
        employeeName: identity.employeeName,
        latitude: loc ? loc.lat : null,
        longitude: loc ? loc.lng : null,
        accuracy: loc ? loc.accuracy : null,
        photoDataUrl: photoDataUrl || '',
        synced: false,
        syncedAt: '',
        lastError: '',
        createdAt: isoLocal(timestamp)
      };

      addRecord(record);
      renderHistory();

      // Intentar sincronizar inmediatamente
      var synced = false;
      if (hasScriptUrl() && isOnline()) {
        showLoading(true, 'Enviando registro...');
        synced = await syncRecord(record);
        if (synced) {
          // Liberar foto del registro local ya sincronizado para ahorrar espacio
          var records = loadRecords();
          for (var i = 0; i < records.length; i++) {
            if (records[i].id === record.id && records[i].synced) {
              records[i].photoDataUrl = '';
              break;
            }
          }
          saveRecords(records);
        }
        renderHistory();
      }

      // Preparar para siguiente registro: limpiar foto capturada manual
      resetPhotoForNext();

      var msg = (label || actionLabel(action)) + ' registrada a las ' + formatTime(timestamp) + '.';
      if (synced) {
        toast(msg + ' Sincronizada.', 'success');
      } else if (!hasScriptUrl()) {
        toast(msg + ' Guardada localmente (configura la URL de Apps Script para sincronizar).', 'warn');
      } else if (!isOnline()) {
        toast(msg + ' Guardada localmente. Se enviará cuando vuelva la conexión.', 'warn');
      } else {
        toast(msg + ' Guardada localmente. Se reintentará la sincronización.', 'warn');
      }

    } catch (err) {
      console.error('Error al registrar movimiento:', err);
      toast('Ocurrió un error al registrar el movimiento. Intenta de nuevo.', 'error');
    } finally {
      showLoading(false);
      state.isSubmitting = false;
      setActionButtonsDisabled(false);
    }
  }

  function resetPhotoForNext() {
    // Mantener la cámara encendida pero limpiar la foto capturada para forzar una nueva
    state.lastPhotoDataUrl = null;
    var preview = $('photoPreview');
    preview.src = '';
    preview.classList.add('hidden');
    var video = $('video');
    if (isCameraActive()) {
      video.classList.remove('hidden');
      $('btnRetake').disabled = true;
      setCameraStatus('Cámara activa. Se tomará una nueva foto en el próximo registro.', 'ready');
    } else {
      $('cameraPlaceholder').classList.remove('hidden');
      setCameraStatus('Foto pendiente para el siguiente registro.', '');
    }
  }

  // ============================================================
  // HISTORIAL
  // ============================================================
  function renderHistory() {
    var records = loadRecords();
    var list = $('historyList');
    var pendingCount = records.filter(function (r) { return !r.synced; }).length;

    var badge = $('pendingBadge');
    badge.textContent = pendingCount + (pendingCount === 1 ? ' pendiente' : ' pendientes');
    badge.classList.toggle('synced', pendingCount === 0);

    // Limpiar lista
    list.innerHTML = '';

    if (records.length === 0) {
      list.innerHTML = '<div class="empty-state" id="emptyHistory">' +
        '<p class="empty-title">Sin registros todavía</p>' +
        '<p class="empty-text">Tus movimientos aparecerán aquí.</p>' +
        '</div>';
      return;
    }

    var max = Math.min(records.length, 30);
    for (var i = 0; i < max; i++) {
      list.appendChild(renderHistoryItem(records[i]));
    }
  }

  function renderHistoryItem(record) {
    var item = document.createElement('div');
    item.className = 'history-item';

    var icon = document.createElement('div');
    icon.className = 'history-icon type-' + (record.action || '');
    icon.textContent = actionIcon(record.action);

    var body = document.createElement('div');
    body.className = 'history-body';

    var top = document.createElement('div');
    top.className = 'history-top';

    var actionEl = document.createElement('div');
    actionEl.className = 'history-action';
    actionEl.textContent = record.actionLabel || actionLabel(record.action);

    var timeEl = document.createElement('div');
    timeEl.className = 'history-time';
    timeEl.textContent = formatDateTimeShort(record.timestamp);

    top.appendChild(actionEl);
    top.appendChild(timeEl);

    var details = document.createElement('div');
    details.className = 'history-details';
    var parts = [];
    if (record.employeeName) parts.push(escapeHtml(record.employeeName));
    if (record.employeeId) parts.push('ID: ' + escapeHtml(record.employeeId));
    if (typeof record.latitude === 'number' && typeof record.longitude === 'number') {
      var mapsUrl = 'https://www.google.com/maps?q=' + encodeURIComponent(record.latitude + ',' + record.longitude);
      parts.push('<a href="' + mapsUrl + '" target="_blank" rel="noopener noreferrer">📍 ' + record.latitude.toFixed(5) + ', ' + record.longitude.toFixed(5) + '</a>');
    } else {
      parts.push('Sin ubicación');
    }
    details.innerHTML = parts.join(' &middot; ');

    var badges = document.createElement('div');
    badges.className = 'history-badges';

    var syncBadge = document.createElement('span');
    syncBadge.className = 'badge ' + (record.synced ? 'badge-synced' : 'badge-pending');
    syncBadge.textContent = record.synced ? 'Sincronizado' : 'Pendiente';
    badges.appendChild(syncBadge);

    if (record.photoDataUrl) {
      var photoBadge = document.createElement('span');
      photoBadge.className = 'badge badge-photo';
      photoBadge.textContent = 'Foto';
      badges.appendChild(photoBadge);
    }

    if (typeof record.latitude === 'number') {
      var gpsBadge = document.createElement('span');
      gpsBadge.className = 'badge badge-gps';
      gpsBadge.textContent = 'GPS';
      badges.appendChild(gpsBadge);
    }

    if (record.lastError && !record.synced) {
      var errBadge = document.createElement('span');
      errBadge.className = 'badge badge-error';
      errBadge.textContent = 'Error de envío';
      badges.appendChild(errBadge);
    }

    body.appendChild(top);
    body.appendChild(details);
    body.appendChild(badges);

    item.appendChild(icon);
    item.appendChild(body);
    return item;
  }
  // ============================================================
  // SERVICE WORKER (OFFLINE)
  // ============================================================
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    // Solo registrar cuando se sirve por http(s) (no file://)
    if (location.protocol !== 'https:' && location.protocol !== 'http:') return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        // SW registrado
        console.log('Service Worker registrado:', reg.scope);
      }).catch(function (err) {
        console.warn('No se pudo registrar el Service Worker:', err);
      });
    });
  }

  // ============================================================
  // EVENTOS UI
  // ============================================================
  function bindEvents() {
    // Botones de acción
    var actionButtons = document.querySelectorAll('.action-btn[data-action]');
    for (var i = 0; i < actionButtons.length; i++) {
      actionButtons[i].addEventListener('click', function () {
        var action = this.getAttribute('data-action');
        var label = this.getAttribute('data-label') || actionLabel(action);
        handleAction(action, label);
      });
    }

    // Cámara
    $('btnToggleCamera').addEventListener('click', async function () {
      if (isCameraActive()) {
        stopCamera();
        $('cameraPlaceholder').classList.remove('hidden');
        $('video').classList.add('hidden');
        setCameraStatus('Cámara apagada. Se pedirá acceso al registrar.', '');
      } else {
        await startCamera();
      }
    });

    $('btnCapture').addEventListener('click', function () {
      var photo = capturePhoto();
      if (photo) {
        toast('Foto capturada.', 'success');
      } else {
        toast('No se pudo capturar la foto. Verifica la cámara.', 'warn');
      }
    });

    $('btnRetake').addEventListener('click', function () {
      retakePhoto();
    });

    // Ubicación
    $('btnRefreshLocation').addEventListener('click', async function () {
      $('btnRefreshLocation').disabled = true;
      await getCurrentLocation();
      $('btnRefreshLocation').disabled = false;
    });

    // Sincronizar
    $('btnSyncNow').addEventListener('click', function () {
      if (!hasScriptUrl()) {
        toast('Configura la URL de Apps Script en app.js para sincronizar.', 'warn');
        return;
      }
      if (!isOnline()) {
        toast('Sin conexión. Intenta cuando vuelva la red.', 'warn');
        return;
      }
      syncPending();
    });

    // Guardar identidad al salir
    window.addEventListener('beforeunload', function () {
      var id = getIdentity();
      if (id.employeeId || id.employeeName) saveIdentity(id);
    });
  }

  // ============================================================
  // INICIALIZACIÓN
  // ============================================================
  function init() {
    startClock();
    initIdentity();
    initConnection();
    initLocation();
    bindEvents();
    renderHistory();
    registerServiceWorker();

    // Intento de sincronización al cargar
    if (hasScriptUrl() && isOnline()) {
      setTimeout(function () { syncPending(); }, 1500);
    }

    // Aviso de configuración
    if (!hasScriptUrl()) {
      console.info('TimeWork: configura CONFIG.SCRIPT_URL en app.js con la URL de tu Web App de Google Apps Script.');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
