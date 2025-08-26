function runexportacion(){
  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var IdFile = sheet.getId(); 
  var sendEmail =  getPropertiesD(IdFile,'SendEmail');
   if(sendEmail == 0){
     var messagetoWrite = idMessaage(11);
      PopMessage(messagetoWrite)
         return
  }
  var Segment =  getPropertiesD(IdFile,'Segment');
  var ExportOdoo = getPropertiesD(IdFile,'ExportOdoo');
  if(ExportOdoo == 1){
    var messagetoWrite = idMessaage(15);
    PopMessage(messagetoWrite)
    return
  }
  var NameFile = sheet.getName();
  const DATE = new Date();
  const YEAR = DATE.getFullYear().toString();
  const MONTHS = DATE.getMonth().toString();  
  var idLocation =  getPropertiesD(IdFile,'Location_id');
  var IdOdooUser =  getCustomProperty('IdOdooUser'); 


  var dataSheets = sheet.getSheetByName("CONCENTRADO_CODIGOS");
  var ConcentradoOdoo = dataSheets.getRange('A2:F').getDisplayValues();
  var ConfiabilidadOC = dataSheets.getRange('I3').getValue();
    
  var datasheetsConcentrado = sheet.getSheetByName("RESUMEN");
  var ConfiabilidadTotal = datasheetsConcentrado.getRange("A4:J4").getValues();
  const confAbs = (ConfiabilidadTotal[0][8]).toFixed(3);
  const confNeta = (ConfiabilidadTotal[0][9]).toFixed(3);

  var db =  getPropertiesD(IdFile,'db');
  var url =  getPropertiesD(IdFile,'url');
  var user =  getPropertiesD(IdFile,'user');
  var pwsd =  getPropertiesD(IdFile,'pwsd');
  var odooAuth = Autentification(db, url, user, pwsd);
  if(odooAuth.uid  == 'cancel'){
   return
  }
  var IdInvetoryByOdoo = createInventory(odooAuth, odooAuth.uid, idLocation, NameFile);
    addCustomPropertyD(IdFile, 'IdIvnetory',IdInvetoryByOdoo)
 var dataSheets = sheet.getSheetByName("CONCENTRADO_CODIGOS");
 var ListProducts = dataSheets.getRange("A3:D").getDisplayValues(); 
  upProductsInventory(odooAuth,IdInvetoryByOdoo,odooAuth.uid,idLocation,ListProducts);
}

function createInventory(odooAuth,IdOdooUser,idLocation, NameFile){
  var odooObject = "stock.inventory";
  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var IdFile = sheet.getId(); 
  var localidad =  getPropertiesD(IdFile,'Plant');
  var segmento = getPropertiesD(IdFile,'Segment');
  var monthFile = getPropertiesD(IdFile,'Month');
  var yearFile = getPropertiesD(IdFile,'Year');
  var nameInv = "IF ".concat(segmento).concat(" ( ").concat(yearFile).concat("/").concat(monthFile).concat(")") ;
  var dataToInventoryOdoo = {
    "name": nameInv,
    "company_id": 1,
    "state" : 'confirm',
    "location_ids": [idLocation],
    "create_uid": parseInt(IdOdooUser)
  };
  return result = OdooAPI2.createRecord(odooAuth,odooObject,dataToInventoryOdoo);
}

function getIdInventory(odooAuth,idInventory){
    var odooObject = "stock.inventory";
    var searchFilter = [[["company_id", "=", 1],["id","=",idInventory]]];
    return OdooAPI2.searchReadRecord(odooAuth, odooObject, searchFilter);
}

function upProductsInventory(odooAuth,idInventory,useridOdoo,idlocation,List){
  var odooObject = "stock.inventory.line";
  for(var i = 0; i < List.length; i++){
     var productid, qty, dataProducts;
    if(List[i][0].length>1){
     productid = List[i][0];
     qty =List[i][3];
        dataProducts = [{
       "inventory_id": parseInt(idInventory),
       "product_id": parseInt(productid),
       "product_qty":  parseInt(qty),
       "location_id": parseInt(idlocation),
       "company_id": 1,
       "create_uid": parseInt(useridOdoo) 
     }];     
    }
    OdooAPI2.createRecord(odooAuth, odooObject, dataProducts); 
   }
}
