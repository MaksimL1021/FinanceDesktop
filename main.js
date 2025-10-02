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

ipcMain.handle('export-data', async (event, content, extension, period) => {
  const { dialog } = require('electron');
  
  const periodNames = {
    'all': 'все-данные',
    'current-month': 'текущий-месяц',
    'last-month': 'прошлый-месяц',
    'current-year': 'текущий-год',
    'custom': 'выбранный-период'
  };
  
  const periodName = periodNames[period] || 'экспорт';
  const defaultName = `mani-control-${periodName}-${new Date().toISOString().split('T')[0]}.${extension}`;
  
  const filters = extension === 'xlsx' 
    ? [{ name: 'Excel файлы', extensions: ['xlsx'] }, { name: 'Все файлы', extensions: ['*'] }]
    : [{ name: 'CSV файлы', extensions: ['csv'] }, { name: 'Все файлы', extensions: ['*'] }];
  
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Сохранить экспорт данных',
    defaultPath: defaultName,
    filters: filters
  });
  
  if (!result.canceled && result.filePath) {
    if (extension === 'xlsx') {
      fs.writeFileSync(result.filePath, content);
    } else {
      fs.writeFileSync(result.filePath, content, 'utf8');
    }
    return { success: true, path: result.filePath };
  }
  
  return { success: false };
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