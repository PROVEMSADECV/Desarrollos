function importodooOriginal(){
 var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var IdFile = sheet.getId(); 
  var NameFile = sheet.getName();
  const DATE = new Date();
  const YEAR = DATE.getFullYear().toString();
  var db =  getPropertiesD(IdFile,'db');
  var url =  getPropertiesD(IdFile,'url');
  var user =  getPropertiesD(IdFile,'user');
  var pwsd =  getPropertiesD(IdFile,'pwsd');
  var odooAuth = OdooAPI2.login(db, url, user, pwsd);//Autentification(db, url);
  if(odooAuth.uid  == 'cancel'){
   return
  }
  var idLocation = getPropertiesD(IdFile,'Location_id');
  var datasa = ProductsOdooO(odooAuth,Number(idLocation));
  ListProductsOdoo(datasa)
}

function ProductsOdooO(odooAuth,idLocation){
    var odooObject = "stock.quant";
    var searchFilter = [["location_id","=",idLocation]];
    var opt_displayFilter = {"fields": ["id","product_id","company_id", "quantity"], "limit": 6000};
    return OdooAPI2.searchReadRecord(odooAuth,odooObject,searchFilter)
    
}

function ListProductsOdoo(data){
var list = new Array(data.length);
    for(var i = 0; i < list.length; i++){
     var row = new Array(2); 
      row[0] = data[i].product_id;           
      row[1] = data[i].quantity;
      list[i] = row; 
    }
  if(list != null){
    var sheet = SpreadsheetApp.getActiveSpreadsheet();
    var dataSheets = sheet.getSheetByName("ODOOORIGINAL");
    dataSheets.getRange("A2:B").clear()
    dataSheets.getRange(2,1,list.length, list[0].length).setValues(list); 
  }
}

