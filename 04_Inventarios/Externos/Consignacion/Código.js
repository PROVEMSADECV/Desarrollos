/*----------------------------------------------------------------------
Proyecto: Automatización de Carpetas y Archivos para Inventarios Fisicos
@autor: Manuel Hernandez Ble
@modificado por: Manuel Hernandez Ble
Fecha de creación: 28/01/2021
Fecha de modificación: 28/01/2021
@Version 1.0.0.0
-------------------------------------------------------------------------
Run(): Función inicial del proceso.
*/
function runU() {
  const FOLDERS_MAPPED = FOLDERS_MAPS;
  const FILES_MAPPED = files_MAP;
  const DATE = new Date();
  const YEAR = "2025";
  var numbeerMonth = "08";
  const MONTH = "08 AGOSTO"; //MONTHS_MAP[DATE.getMonth()];
  createFolders(FOLDERS_MAPPED, FILES_MAPPED, YEAR, MONTH);
}
/*
---------------------------------------------------------------------------
createFolders(): Realiza la búsqueda en el arreglo config.gs 
de los datos a procesar por inventarios fisicos.
----------------------------------------------------------------------------
@param {array} foldersMapped - Los valores de entrada de inventarios fisicos (name).
@param {number} year - El valor de entrada del año actual
@param {number} month - El valor de entrada del mes actual
----------------------------------------------------------------------------
*/
function createFolders(foldersMapped, filesMapped, year, month){ 
  for(var i = 0; i < foldersMapped.length; i++){
    console.log("Creating folder to ", foldersMapped[i].name,">",year, ">",month, ">","EXTERNOS");
    let folderRootId  = foldersMapped[i].root;
    console.log("FolderRootId", folderRootId)
    //Search or create year Folder
    let folderYearId = searchOrCreate(folderRootId, year);
    console.log(">folderYearId: ", folderRootId);
    //Search or create month folder
    let folderMonthId = searchOrCreate(folderYearId, month);
    console.log(">folderMonthId: ", folderMonthId)
    //Search or create MENSUAL folder
    let folderMonth = searchOrCreate(folderMonthId, "EXTERNOS");
    console.log(">folderMonth: ", folderMonth)
    //Search or create Files by segment
    var externo = foldersMapped[i].emails;
     //Create folder "Ajuste Odoo"
    let folderAjustOdoo = searchOrCreate(folderMonth, "Ajuste Odoo");
    console.log(">folderAjustOdoo: ", folderAjustOdoo)
    var segto = foldersMapped[i].segment.length;
    var SaveIdUrl = []
    for(var n = 0; n < segto; n++){
      var segtoname = foldersMapped[i].segment[n].segment_name;
      let FilesId = searchOrCreateFile(folderMonth, segtoname, filesMapped[foldersMapped[i].segment[n].bandera], foldersMapped[i].propertys);
       addCustomProperty(FilesId,'Location_id',foldersMapped[i].segment[n].location_id)
       addCustomProperty(FilesId, 'Month',month)
       addCustomProperty(FilesId, 'Year',year)
       addCustomProperty(FilesId, 'IdIvnetory',0)
       addCustomProperty(FilesId, 'emailTo',foldersMapped[i].emailTo)
       addCustomProperty(FilesId, 'CountAutomatic',0)
       addCustomProperty(FilesId, 'CountManual',0)
       addCustomProperty(FilesId, 'SendEmail',0)
       addCustomProperty(FilesId, 'ExportOdoo',0)    
       addCustomProperty(FilesId, 'db','odoo')
       addCustomProperty(FilesId, 'url','http://odoo.provem.com')
       addCustomProperty(FilesId, 'user','admin')
       addCustomProperty(FilesId, 'pwsd','L0sB0ng0l4')  
     }
     //Search or create by Segment in "AjusteOdoo"
    for(var m = 0; m < foldersMapped[i].segment.length; m++){
    let FilesIdCS = searchOrCreateFile(folderAjustOdoo,foldersMapped[i].segment[m].segment_name + "-Pendiente", filesMapped[1], foldersMapped[0].propertys[0]);
    SaveIdUrl.push(foldersMapped[i].segment[m].segment_name,FilesIdCS)
    }
    //Search or create Files concentrate
    let nameC = foldersMapped[i].name.substr(0,1) + ": CONCENTRADO AJUSTES";
    let FileId = searchOrCreateFile(folderMonth,nameC,filesMapped[2], foldersMapped[0].propertys);
  }
}
/*
searchOrCreateFile(): Crea o busca archivos (p.e: Concentrado Contabilidad y
Inventario fisico).
--------------------------------------------------------------------------
@param {string} folderRootID - Id de la carpeta donde se va a crear el archivo.
@param {string} segment - Name del archivo a crear.
@param {string} filesFormat - Id de la plantilla a crear para el archivo.
---------------------------------------------------------------------------
*/
function searchOrCreateFile(folderRootID, segment, filesFormat, propertys){
  let folderRoot = DriveApp.getFolderById(folderRootID);
  let file1 = folderRoot.getFilesByName(segment)
   while (file1.hasNext()) {
     var file = file1.next();
     return file.getId();
   } 
   console.log("Creating File: ",segment, "to", folderRootID, filesFormat)
   let Newfile = DriveApp.getFileById(filesFormat).makeCopy(segment, folderRoot);
   addCustomProperties(Newfile.getId(),propertys)
   addCustomProperty(Newfile.getId(),'Segment',Newfile.getName())
   return Newfile.getId();
}
/*
searchOrCreate(): Crea o busca las carpetas a procesar.
------------------------------------------------------------------------------
@param {string} folderRootID - Id de la carpeta donde se va a crear el archivo.
@param {string} name - Name del archivo a crear.
------------------------------------------------------------------------------
*/
function searchOrCreate(folderRootID, name, propertys){
  let folderRoot = DriveApp.getFolderById(folderRootID);
  let folders = folderRoot.getFoldersByName(name);
  while (folders.hasNext()) {
   let folder = folders.next();
   return folder.getId();
  }
  console.log("Creating subfolder: ",name, " to ", folderRootID)
  let newFolder = folderRoot.createFolder(name);
  return newFolder.getId();
}

function addCustomProperties(fileId,propertys) {
  for(var j = 0; j < propertys.length; j++){
  Drive.Properties.insert(propertys[j], fileId);
  }
}

function addCustomProperty(fileId,keyVariable,valueVariable){
  var resource = {key: keyVariable, value: valueVariable, visibility: 'PUBLIC'}
  Drive.Properties.insert(resource, fileId)
}