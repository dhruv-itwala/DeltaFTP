const { app, BrowserWindow, Tray, Menu, shell, Notification, clipboard } = require('electron');
const path = require('path');
const { startServer } = require('../server/src/index');

// High-Performance Engine Flags for Rapid Cold-Startup
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('high-dpi-support', '1');

let mainWindow = null;
let tray = null;
let serverInstance = null;
let serverPort = 5000;
let primaryLanIp = '127.0.0.1';
let isQuitting = false;

// Ensure only a single instance of DeltaFTP runs
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

async function bootServer() {
  try {
    const result = await startServer(serverPort);
    serverInstance = result.server;
    primaryLanIp = result.primary?.ip || '127.0.0.1';
    serverPort = result.port;
    console.log(`[Electron] Server ready on http://${primaryLanIp}:${serverPort}`);
  } catch (err) {
    console.error('[Electron] Failed to start server:', err);
    // If port 5000 is occupied, try 5055
    if (err.code === 'EADDRINUSE') {
      serverPort = 5055;
      const retry = await startServer(serverPort);
      serverInstance = retry.server;
      primaryLanIp = retry.primary?.ip || '127.0.0.1';
    }
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 980,
    minHeight: 660,
    title: 'DeltaFTP - Cross-Device LAN FTP Hub',
    icon: iconPath,
    autoHideMenuBar: true,
    show: false,
    backgroundColor: '#f8fafc',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  const appUrl = `http://localhost:${serverPort}`;
  mainWindow.loadURL(appUrl);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  // Fast-start fallback: show window within 600ms even if Chromium lags behind
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
    }
  }, 600);

  // Handle close: minimize to tray instead of abruptly closing,
  // so mobile phones can continue transferring files in the background!
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();

      if (Notification.isSupported()) {
        new Notification({
          title: 'DeltaFTP is still running',
          body: `Running in background on ${primaryLanIp}:${serverPort}. Your phones can still connect! Right-click tray to quit.`,
          icon: iconPath
        }).show();
      }
    }
    return false;
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Open external links in default OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');

  try {
    tray = new Tray(iconPath);
  } catch (e) {
    console.warn('Tray icon could not be created:', e.message);
    return;
  }

  const lanUrl = `http://${primaryLanIp}:${serverPort}`;

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open DeltaFTP',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        } else {
          createWindow();
        }
      }
    },
    {
      label: 'Open in Web Browser',
      click: () => {
        shell.openExternal(`http://localhost:${serverPort}`);
      }
    },
    {
      label: `Copy Phone LAN URL (${lanUrl})`,
      click: () => {
        clipboard.writeText(lanUrl);
      }
    },
    { type: 'separator' },
    {
      label: 'Quit DeltaFTP',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setToolTip(`DeltaFTP Hub (${primaryLanIp}:${serverPort})`);
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });
}

app.whenReady().then(async () => {
  await bootServer();
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
  if (serverInstance && serverInstance.close) {
    try {
      serverInstance.close();
    } catch {}
  }
});

app.on('window-all-closed', () => {
  // On Windows, keep running in tray unless explicit quit
  if (process.platform !== 'win32' || isQuitting) {
    app.quit();
  }
});

