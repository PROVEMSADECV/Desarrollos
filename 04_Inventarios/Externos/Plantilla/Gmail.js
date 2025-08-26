function SendEmail(cTTT,ConfiabilidadTotal,status){
  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var IdFile = sheet.getId(); 
  var urlFile  = sheet.getUrl();
  var localidad =  getPropertiesD(IdFile,'Plant');
  var segmento = getPropertiesD(IdFile,'Segment');
  var monthFile = getPropertiesD(IdFile,'Month');
  var yearFile = getPropertiesD(IdFile,'Year');
  var emailTo = getPropertiesD(IdFile,'emailTo');
  var inventory  = {
    Plant : localidad,
    Segment : segmento,
    urlfile : urlFile,
    porcentaje : cTTT,
    status : status
  }; 
    var inventoryOdoo  = {
    Plant : ConfiabilidadTotal[0][0],
    Segment : ConfiabilidadTotal[0][0],
    cn : (parseFloat(ConfiabilidadTotal[0][9]).toFixed(3))*100,
    ca : (parseFloat(ConfiabilidadTotal[0][8]).toFixed(3))*100
  };
  var candidate = emailTo;
  var copy = "f.monroy@provem.com, m.hernandez@provem.com, i.franco@provem.com, f.tellezgiron@provem.com, l.andalco@provem.com, e.vega@provem.com";
  var templ = HtmlService.createTemplateFromFile('template');
  templ.candidate = candidate;
  templ.inventory = inventory;
  templ.inventoryOdoo = inventoryOdoo;
  var message = templ.evaluate().getContent();  
    var titleEmail = "IF ".concat(localidad).concat("-").concat(segmento).concat(" ( ").concat(yearFile).concat("/").concat(monthFile).concat(")") ;
  MailApp.sendEmail({
    to: candidate,
    cc: copy,
    subject: titleEmail,
    htmlBody: message
  });
}