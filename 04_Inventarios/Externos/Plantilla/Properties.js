function getCustomProperty(keyVariable){
 var documentProperties = PropertiesService.getDocumentProperties()
 return documentProperties.getProperty(keyVariable)
}

function getPropertiesD(IdFile,keyProperty){
  return Drive.Properties.get(IdFile,keyProperty,{'visibility': 'PUBLIC'}).value
}

function addCustomPropertyD(fileId,keyVariable,valueVariable){
  var resource = {key: keyVariable, value: valueVariable, visibility: 'PUBLIC'}
  Drive.Properties.insert(resource, fileId)
}

function addCustomProperty(keyVariable,valueVariable){
 var documentProperties = PropertiesService.getDocumentProperties()
 documentProperties.setProperty(keyVariable, valueVariable)
}

function addCustomProperties(properties){
 var documentProperties = PropertiesService.getDocumentProperties()
 documentProperties.setProperties(properties)
}

function obtenerMesEnLetrasMayusculas() {
  var fecha = new Date(); // Fecha actual
  var meses = [
    "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
    "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"
  ];
  
  var mesEnLetras = meses[fecha.getMonth()]; // Obtener el mes en letras mayúsculas
  Logger.log(mesEnLetras); // Mostrar el resultado en el log
  return mesEnLetras;
}


//==================================================================
function ResetConteoManual(){
  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var IdFile = sheet.getId(); 
  var messagetoWrite = idMessaage(17);
  var ui = SpreadsheetApp.getUi();
  var response = ui.alert(messagetoWrite, ui.ButtonSet.YES_NO);
  if(response == ui.Button.NO || response == ui.Button.CLOSE || response == ui.Button.CANCEL){
      return
  }
  else{
    var valuetoEvaluate = 0;
    addCustomPropertyD(IdFile,'CountManual',valuetoEvaluate);
    var valEmail=0;
    addCustomPropertyD(IdFile,'SendEmail',valEmail);
  }
}

function WriteFinalData(){
var sheet = SpreadsheetApp.getActiveSpreadsheet();
var dataSheets = sheet.getSheetByName("RESUMEN");
var IdFile = sheet.getId();  
var localidad =  getPropertiesD(IdFile,'Plant');
    dataSheets.getRange(2,4).setValue(localidad);
var segmento = getPropertiesD(IdFile,'Segment');
  dataSheets.getRange(4,1).setValue(segmento);
  const DATE = new Date();
  dataSheets.getRange(2,6).setValue(DATE);
  var HOUR = DATE.getHours();
  var MINUTES = DATE.getMinutes();
  dataSheets.getRange(2,8).setValue(HOUR + ":" + MINUTES);
}

function Autentification(db, url, user, pwsd){
  var odooAuth = false;
  var m = 0;
  while(m==0 || m==3){
    var active_user = Session.getActiveUser().getEmail();
    var passwordOdoo = Browser.inputBox("usuario Odoo: " + active_user, 'Ingresar contraseña Odoo', Browser.Buttons.OK);
    odooAuth = OdooAPI2.login(db, url, user, pwsd);
     if(odooAuth.userId != false){
       m=1;
       addCustomProperty('IdOdooUser',odooAuth.userId);
     }
    else if(odooAuth.userId  == 'cancel'){
      m=3
    } 
 }
  return odooAuth
}
