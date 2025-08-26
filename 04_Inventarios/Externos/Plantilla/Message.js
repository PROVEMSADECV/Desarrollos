function idMessaage(idMesage){
var Message = "";

switch (idMesage)  {
        case 1:
            var sheet = SpreadsheetApp.getActiveSpreadsheet();
            var IdFile = sheet.getId(); 
            const countManual =  getPropertiesD(IdFile,'CountManual');
            Message = "¿Desea comprobar el conteo Manual? #Intentos " + (parseInt(countManual)+1)   ;
            break;
        case 2:
            var numProducts = getCustomProperty('EstatusCount')
            Message = "Existen diferencias en el concentrado de los pasillos/racks escaneados" + numProducts + ". No es posible comprobar el conteo de tarimas manuales";
            break;
      case 3:
            Message = "Favor de comunicarse con Sistemas Provem. Ha cumplido el número máximo de intentos permitidos";
            break;
      case 4:
            Message = "Procesando la información";
            break;
      case 5:
            Message = "¡Revisar la cantidad de pasillos/racks [Escaner vs Manual] del inventario. Favor de revisar la información [Escaner y/o Manual] y ejecutar las validaciones correspondientes nuevamente.!";
            break;
       case 6:
            Message = "El Porcentaje de Confiabilidad es :";
            break;
       case 7:
            Message = "Validando el concentrado de IF vs concentrado de Odoo";
            break;
       case 8:
            Message = "Sistema de Automatización Inventarios PROVEM Finalizado";
            break;
       case 9:
            Message = "Se ha replicado la información al sistema ERP ODOO";
            break;
       case 10:
            Message = "No ha cumplido la confiabilidad absoluta permitida. Favor de enviar correo electrónico a CONTRALORIA para subir el inventario mediante la confiabilidad neta.";
            break;
     case 11:
            Message = "Esta comparación depende del conteo de etiquetas escaneadas.";
            break;
      case 12:
            Message = "Importando datos del sistema ERP ODOO. Exitosamente";
            break;
        case 13:
            Message = "Error. Favor de seguir los pasos correspondientes del procedimiento de invetarios fisicos";
            break;
      case 14:
            Message = "Ya fue evaluado la comprobación. Favor de seguir los pasos correspondientes";
            break;
       case 15:
            Message = "Los datos han sido exportados a ODOO exitosamente."
            break;
       case 16:
            Message = "Contabilizar y validar nuevamente el conteo [RECHAZADOS]."
            break;
  default:
            v = "error";
            break;
    }
  return Message
}

function PopMessage(messageToWrite){
 SpreadsheetApp.getUi().alert(messageToWrite) 
}
