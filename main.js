const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
const dataFile = path.join(__dirname, 'data.json');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1e1e1e',
    show: false,
    fullscreen: true,
    maximizable: true,
    resizable: true
  });

  mainWindow.loadFile('index.html');
  
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

function initializeData() {
  if (!fs.existsSync(dataFile)) {
    const initialData = {
      expenses: [],
      categories: [
        "Еда и напитки",
        "Транспорт", 
        "Развлечения",
        "Покупки",
        "Здоровье",
        "Образование",
        "Коммунальные услуги",
        "Путешествия",
        "Спорт",
        "Прочее"
      ],
      budget: {},
      settings: {}
    };
    fs.writeFileSync(dataFile, JSON.stringify(initialData, null, 2));
  }
}

ipcMain.handle('get-data', () => {
  const data = fs.readFileSync(dataFile, 'utf8');
  return JSON.parse(data);
});

ipcMain.handle('save-data', (event, data) => {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
  return true;
});

ipcMain.handle('add-expense', (event, expense) => {
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  data.expenses.push(expense);
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
  return expense;
});

ipcMain.handle('set-budget', (event, monthKey, amount) => {
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  data.budget[monthKey] = amount;
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
  return true;
});

app.whenReady().then(() => {
  initializeData();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});