"use strict";
function onOpen() {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('📋 CRUD')
        .addItem('➕ Crear', 'createRow')
        .addItem('📄 Leer', 'readRows')
        .addItem('✏️ Editar fila 2', 'updateRow')
        .addItem('🗑️ Eliminar fila 3', 'deleteRow')
        .addToUi();
}
