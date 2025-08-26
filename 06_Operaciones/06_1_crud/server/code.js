const SHEET_ID = '1C8kafaajy3rsZJxtFQz-1q_jEu_9w_O8FH56e8zfAy0'; // Replace with your Google Sheet ID
const SHEET_NAME = 'Sheet1';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index');
}

// Read all data from Google Sheets
function getData() {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  const headers = data.shift();
  return data.map((row, i) => {
    return {
      ID: i + 1,
      Name: row[0],
      Email: row[1],
    };
  });
}

// Add new data to the Google Sheet
function addData(payload) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  sheet.appendRow([payload.name, payload.email]);
}

// Update an existing entry in the Google Sheet
function updateData(payload) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  const rowIndex = payload.ID;

  sheet.getRange(rowIndex + 1, 1).setValue(payload.Name);
  sheet.getRange(rowIndex + 1, 2).setValue(payload.Email);
}

// Delete an entry in the Google Sheet
function deleteData(payload) {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  const rowIndex = payload.id;

  sheet.deleteRow(rowIndex + 1);
}
