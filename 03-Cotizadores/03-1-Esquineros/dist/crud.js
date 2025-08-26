"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MyApp;
const SHEET_NAME = 'Sheet1';
// Crear
function createRow() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    sheet === null || sheet === void 0 ? void 0 : sheet.appendRow(['Nuevo', 'nuevo@email.com']);
}
// Leer
function readRows() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const data = sheet === null || sheet === void 0 ? void 0 : sheet.getDataRange().getValues();
    Logger.log(data);
}
// Actualizar fila 2
function updateRow() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    sheet === null || sheet === void 0 ? void 0 : sheet.getRange(2, 1, 1, 2).setValues([['Editado', 'editado@email.com']]);
}
// Eliminar fila 3
function deleteRow() {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    sheet === null || sheet === void 0 ? void 0 : sheet.deleteRow(3);
}
function calculateWeight(alaA, AlaB, calibre, longitud) {
    const data = 39.37 * (alaA + AlaB) * (calibre / 1e3) * .012 * longitud / 1e3;
    return data;
}
function calculateml(longitud, cantidad, udm) {
    var data;
    switch (udm) {
        case 'Millar':
            data = longitud * cantidad * 1000;
            break;
        case 'Pieza':
            console.log('Delete');
            data = longitud * cantidad;
            break;
    }
    return data;
}
function calculateTotalWeight(peso, cantidad, udm) {
    var data;
    switch (udm) {
        case 'Millar':
            data = peso * cantidad * 1000;
            break;
        case 'Pieza':
            data = peso * cantidad;
            break;
    }
    return data;
}

