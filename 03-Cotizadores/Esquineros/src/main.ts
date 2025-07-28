/*ID = 1YoWyhjMgse_HOOTUrHoOPBV7Ed0qShHvrEGgS957MIMIaEDLyBU3xuRZ
Link de Google Sheet = https://docs.google.com/spreadsheets/d/1B4yj2yPZwykktiJKX4phYLyoxcvQZQZQiKXb5iw5hmc/edit?gid=928652619#gid=928652619

http://localhost:54249/?code=4/0AVMBsJhiZYfqARzp3udk6ZRDNAIwWH1-NiznTOiaHHwQD1mMBPGrPblMVLT_ANgckMRVXA&scope=email%20profile%20https://www.googleapis.com/auth/logging.read%20https://www.googleapis.com/auth/service.management%20https://www.googleapis.com/auth/cloud-platform%20https://www.googleapis.com/auth/script.webapp.deploy%20https://www.googleapis.com/auth/script.deployments%20https://www.googleapis.com/auth/script.projects%20https://www.googleapis.com/auth/drive.metadata.readonly%20https://www.googleapis.com/auth/drive.file%20https://www.googleapis.com/auth/userinfo.profile%20https://www.googleapis.com/auth/userinfo.email%20openid&authuser=0&hd=provem.com&prompt=consent
*/


const SHEET_NAME = 'CLIENTE';

function getSheet(): GoogleAppsScript.Spreadsheet.Sheet {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error(`Sheet "${SHEET_NAME}" not found`);
  return sheet;
}

export function setup(): void {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet(SHEET_NAME);
  sheet.appendRow(['ID', 'Name', 'Email']);
}

export function createRecord(id: number, name: string, email: string): void {
  const sheet = getSheet();
  sheet.appendRow([id, name, email]);
}

export function readRecords(): any[][] {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  Logger.log(data);
  return data;
}

export function updateRecord(id: number, newName: string, newEmail: string): boolean {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      sheet.getRange(i + 1, 2).setValue(newName);
      sheet.getRange(i + 1, 3).setValue(newEmail);
      return true;
    }
  }
  return false;
}

export function deleteRecord(id: number): boolean {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

export function calculateWeight(alaA: number , AlaB: number, calibre : number, longitud: number) : number{
 const data = 39.37*(alaA+AlaB)*(calibre/1e3)*.012*longitud/1e3;
return data
}

export function calculateml(longitud: number, cantidad : number, udm : number) : number {
    const data = 0;
  switch (udm) {
    case udm: 1
        const data = longitud*cantidad;
      break;
  
    default:
      
      break;
  }

  return data
}