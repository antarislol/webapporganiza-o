const { app, BrowserWindow } = require('electron');
const serve = require('electron-serve').default || require('electron-serve');
const path = require('path');

const loadURL = serve({ directory: 'out' });

let mainWindow;

app.on('ready', async () => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, 'public/icons/icon-512.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  mainWindow.removeMenu(); // Remove default windows menu
  await loadURL(mainWindow);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
