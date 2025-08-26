function ProcesaIF() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const hojaDatos = ss.getSheetByName("CONTEO");

  // Obtener datos de la columna A (Descripción) y B (Cantidad)
  const ultimaFila = hojaDatos.getLastRow();
  const datos = hojaDatos.getRange("A2:E" + ultimaFila).getValues();

  // Contar ocurrencias y cantidadFr cantidades
  const resumen = {};
  datos.forEach(([id,codigo,descripcion,cantidad,peso]) => {
     if (descripcion && cantidad>0) {
      if (!resumen[descripcion]) {
        resumen[descripcion] = { 
          ids: new Set(),
          codigos: new Set(),
          tarimas: 0, 
          cantidadF: 0,
          pesoF:0 
        };
      }
      resumen[descripcion].ids.add(id);
      resumen[descripcion].codigos.add(codigo);
      resumen[descripcion].tarimas += 1;
      resumen[descripcion].cantidadF += Number(cantidad) || 0;
      resumen[descripcion].pesoF += (Number(cantidad) || 0) * (Number(peso) || 0) ;
    }
  });

  // Crear o limpiar hoja Resumen
  const nombreResumen = "OCULTO";
  let hojaResumen = ss.getSheetByName(nombreResumen);
  if (hojaResumen) {
    hojaResumen.clear();
  } else {
    hojaResumen = ss.insertSheet(nombreResumen);
  }

  // Escribir encabezados
  hojaResumen.getRange("A1:G1").setValues([["ID", "CANTIDAD", "CODIGO", "DESCRIPCION", "PESO", "CANTIDAD", "TARIMAS"]]);

  // Convertir y escribir resultados
  const filas = Object.entries(resumen).map(([desc, datos]) => [
    [...datos.ids].join(', '),  
    datos.cantidadF,
    [...datos.codigos].join(', '), 
    desc,
    datos.pesoF,
    datos.cantidadF,
    datos.tarimas,
  ]);
  hojaResumen.getRange(2, 1, filas.length, 7).setValues(filas);

 // Ocultar hoja
  hojaResumen.hideSheet();
}
