function lecturaDatos(){
    const sheet = SpreadsheetApp.getActiveSpreadsheet();
    const dataSheet = sheet.getSheetByName('Datos');
    var data = dataSheet.getRange('A2:C').getDisplayValues();
    var login = loginOdoo();
    exportarConsumos(data,login);
}

function loginOdoo(){
    var m = 0;
    var odooAuth = false;
    while (m==0){
        var correo = Browser.inputBox("Iniciar" ,'Ingresar correo Odoo', Browser.Buttons.OK);
        var pass = Browser.inputBox("usuario Odoo: " + correo, 'Ingresar contraseña Odoo', Browser.Buttons.OK);
        odooAuth = manufacturing.login("alesco13","http://104.154.199.47:8013/jsonrpc","admin","admin031221");
        if(odooAuth.uid != false){
            m = 1;
        }
    }
return odooAuth
}

function exportarConsumos(data,login){
/*
1.- Crear el stock_picking
2.- Obtienes el ID Picking
3.- Subes los datos con un for de cada producto relacionado al ID del picking
4.- confimas la informaicon
*/ 
   var odooObject1 = "stock.picking";
   var dataSP1 =  {
    "date": new Date(),
    "picking_type_id" : 306,
    "create_uid": 1
  };
    var idSP = manufacturing.createRecord(login,odooObject1,dataSP1);
    var odooObject2 = "stock.move.line";
    for (var i = 0; i < data.length ; i++){
        var ID,Producto,Cantidad,Planta;
        if(data[i][0].length>1){
            ID = data[i][0];
            Cantidad = data[i][2];
           var dataSP2 = [
                {
                    "product_id" : ID,
                    "product_uom_qty" : parseInt(Cantidad),
                    "picking_id" : parseInt(idSP)
                }
            ]
        }
            manufacturing.createRecord(login, odooObject2, dataSP2); 
    }
}


