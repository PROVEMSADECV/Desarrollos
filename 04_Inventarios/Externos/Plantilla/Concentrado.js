function RunningConcentrado() {
  const dataSheets = ["OCULTO","ODOOORIGINAL"];
  var data = {};
  var arrayD = [];
  const filter = ['#N/A', '#¡VALOR!','#VALUE!'];
  var conteoTotal = 0;
 for(var c = 0; c < dataSheets.length; c++){
    var sheet = SpreadsheetApp.getActiveSpreadsheet();
    var dataSheet = sheet.getSheetByName(dataSheets[c])
    if(dataSheets[c]=="ODOOORIGINAL"){
      var notation = "A2:F";
      var count = 1;
    }
   else{
     var notation = "A2:G";
     var count = 2;
       }
    if(dataSheet !== undefined){
      var rows = dataSheet.getRange(notation).getDisplayValues();
        for(var f = 0; f < rows.length; f++){  
          if(filter.indexOf(rows[f][0]) == -1 && rows[f][0].length>0  && (rows[f][0] != "4521" && rows[f][0] != "8190" && rows[f][0] != "4544" && rows[f][0] != "4543") ){
          if(data[rows[f][0]] == undefined){
            data[rows[f][0]] = {
              'ID':  conteoTotal++,
              'CODIGO' : rows[f][2],
              'DESCRIPCION': rows[f][3],
              'IF[UNIDAD]': 0,
              'IF[TARIMAS]': 0,
              "IF[PESO]": 0,
              "ODOO[UNIDAD]": 0,
              "ODOO[PESO]": 0
            }
          }
            if(count == 2){
            data[rows[f][0]]["IF[UNIDAD]"] += parseInt(rows[f][5]);
            data[rows[f][0]]["IF[TARIMAS]"] += parseInt(rows[f][6]);
            data[rows[f][0]]["IF[PESO]"] += parseInt(rows[f][4]);
            }
            else if(count == 1){
             data[rows[f][0]]["ODOO[UNIDAD]"] += parseInt(rows[f][1])|0.0;
             data[rows[f][0]]["ODOO[PESO]"] += parseInt(rows[f][5])|0.0;
            }
        }
      }
    }
  }
 var sheet = SpreadsheetApp.getActiveSpreadsheet();
 var dataSheet = sheet.getSheetByName("CONCENTRADO_CODIGOS")
 dataSheet.getRange("A3:H").clear(); 
  for (var key in data) { 
  var value = data[key];
  var keyint = parseInt(value['ID']); 
   dataSheet.getRange(keyint+3,2).setValue(value['CODIGO']);
   dataSheet.getRange(keyint+3,3).setValue(value['DESCRIPCION']);
   dataSheet.getRange(keyint+3,4).setValue(value['IF[UNIDAD]']);
   dataSheet.getRange(keyint+3,5).setValue(value['IF[TARIMAS]']);
   dataSheet.getRange(keyint+3,6).setValue(value['IF[PESO]']);
   dataSheet.getRange(keyint+3,7).setValue(value['ODOO[UNIDAD]']);
   dataSheet.getRange(keyint+3,8).setValue(value['ODOO[PESO]']);
  }
}