function running(){
    if(getCustomProperty('EstatusCount')>0){
      var messagetoWrite = idMessaage(2);
      PopMessage(messagetoWrite)
      return
    }
  
  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var IdFile = sheet.getId(); 
  var sendEmail =  getPropertiesD(IdFile,'SendEmail');
   if(sendEmail != 0){
     var messagetoWrite = idMessaage(14);
     PopMessage(messagetoWrite)
     return
  } 
    
  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var messagetoWrite = idMessaage(1);
  var ui = SpreadsheetApp.getUi();
  var response = ui.alert(messagetoWrite, ui.ButtonSet.YES_NO);
  if(response == ui.Button.NO || response == ui.Button.CLOSE || response == ui.Button.CANCEL){
      return
  }
  importodooOriginal();
  ProcesaIF();
  RunningConcentrado();

  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var dataSheets = sheet.getSheetByName("CONCENTRADO_CODIGOS");
  var dif_abs= parseFloat(dataSheets.getRange('I1').getValue()).toFixed(2);
  var oddo_unidad=parseFloat(dataSheets.getRange('G1').getValue()).toFixed(2);

  if (oddo_unidad===0){
    var var_abs= 100;
  }else{
    var var_abs= dif_abs/oddo_unidad;
  }

  var cTTT= (1-var_abs)*100;

  if(cTTT>=99.8 && cTTT<=100.2){
     var messagetoWrite = idMessaage(6);
      PopMessage(messagetoWrite + " " + cTTT + " %")      
      var sheet = SpreadsheetApp.getActiveSpreadsheet();
      var IdFile = sheet.getId(); 
      var sendEmail =  getPropertiesD(IdFile,'SendEmail');
      if(sendEmail == 0){       
        addCustomPropertyD(IdFile,'SendEmail',1)
        var messagetoWrite = idMessaage(7);
        PopMessage(messagetoWrite)  
        var datasheetsConcentrado = sheet.getSheetByName("RESUMEN");
        var ConfiabilidadTotal = datasheetsConcentrado.getRange("A4:J4").getValues();
        const confAbs = (ConfiabilidadTotal[0][8]).toFixed(3);
        const confNeta = (ConfiabilidadTotal[0][9]).toFixed(3);
         SendEmail(cTTT,ConfiabilidadTotal,"EXITOSO")
        var Segment =  getPropertiesD(IdFile,'Segment');
        WriteFinalData();
     }
  } 
  else{
     var messagetoWrite = idMessaage(6);
      PopMessage(messagetoWrite + " " + cTTT + " %");
      PopMessage(idMessaage(16));
  }
}
