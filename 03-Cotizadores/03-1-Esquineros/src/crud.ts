const SHEET_NAME = 'Sheet1';

// Crear
function createRow(): void {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  sheet?.appendRow(['Nuevo', 'nuevo@email.com']);
}

// Leer
function readRows(): void {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet?.getDataRange().getValues();
  Logger.log(data);
}

// Actualizar fila 2
function updateRow(): void {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  sheet?.getRange(2, 1, 1, 2).setValues([['Editado', 'editado@email.com']]);
}

// Eliminar fila 3
function deleteRow(): void {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  sheet?.deleteRow(3);
}

function calculateWeight(alaA: number , AlaB: number, calibre : number, longitud: number) : number{
 const data = 39.37*(alaA+AlaB)*(calibre/1e3)*.012*longitud/1e3;
return data
}

function calculateml(longitud: number, cantidad : number, udm : string) : number | undefined{
var data;
switch (udm) {
    case 'Millar':
        data = longitud*cantidad*1000;
        break;
    case 'Pieza':
        console.log('Delete');
        data = longitud*cantidad;
        break;
}
return data
}

function calculateTotalWeight(peso : number, cantidad: number, udm : string) : number | undefined{
var data;
switch (udm) {
    case 'Millar':
        data = peso*cantidad*1000;
        break;
    case 'Pieza':
        data = peso*cantidad;
        break;
}
return data
}

 
