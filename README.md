# DeltaFTP — Cross-Device LAN FTP Hub & Auto-Scanner

DeltaFTP is a lightweight, full-stack **MERN-powered Local Area Network (LAN) FTP Hub** designed specifically to solve the common multi-device Wi-Fi problem:
> **The Problem:** You have 3 mobile phones and 2 laptops using FTP with each other. Whenever the Wi-Fi reconnects, switches routers, or DHCP leases change, local IP addresses shift (`192.168.1.14` $\rightarrow$ `192.168.1.28`). Manually checking each phone's screen and typing new IP addresses into an FTP client over and over is tedious.

DeltaFTP runs on your network, automatically probes your subnet in **under 2 seconds**, identifies all active phone/laptop FTP servers, auto-attaches saved credentials, and provides a sleek web-based file manager to browse, upload, download, and stream media directly in your browser on both phones and laptops.

---

## ✨ Features

- 🔍 **Subnet Auto-Discovery:** Automatically detects your active Wi-Fi interface and subnet (e.g. `192.168.0.0/24`, `192.168.1.0/24`, or mobile hotspots `192.168.43.0/24`). Concurrently scans all 254 IPs across mobile FTP ports in ~2 seconds.
- 📱 **Mobile & Desktop Port Coverage:** Scans standard and non-standard mobile ports: `2121` (*WiFi FTP Server*, *Solid Explorer*, *Mi ShareMe*), `2221` (*Primitive FTPd*), `8021`, and standard `21`.
- 🏷️ **Banner Grabbing & Device Identification:** Detects FTP greeting banners to display friendly names (e.g. *Android Phone (WiFi FTP Server)*, *Solid Explorer*, *FileZilla Desktop*).
- 🔐 **Saved Credential Vault:** Remembers usernames and passwords for each device. When a phone's IP shifts on the Wi-Fi, DeltaFTP matches the device and enables **1-Click Connect** without retyping credentials.
- 📂 **Full Web File Manager:**
  - Fast breadcrumb navigation & real-time search filter.
  - Table List View and Grid Card View.
  - **Inline Media Streaming:** View photos (`jpg`, `png`, `webp`, `gif`), stream videos (`mp4`, `webm`, `mkv`), listen to audio/music (`mp3`, `wav`, `m4a`), and view text/code files directly in the browser.
  - **Drag-and-Drop Uploader:** Upload photos, videos, or documents directly into any remote folder with a live progress bar.
  - **File Operations:** Create folders, download files, and delete items.
- 🌐 **Zero App Installation for Other Devices:** Just open `http://<laptop-ip>:5000` in the browser of any phone, tablet, or laptop connected to the same Wi-Fi.

---

## 🚀 Quick Start

### 1. Start the Server
From the project root:
```bash
npm start
```
The console will display:
```
======================================================
🚀 DeltaFTP Server running on http://localhost:5000
📱 LAN Access URL: http://192.168.0.154:5000
📡 Detected Primary Subnet: 192.168.0.0/24
======================================================
```

### 2. Access the Hub
- On your **laptop**: Open [http://localhost:5000](http://localhost:5000)
- On your **phones / other laptops**: Open `http://<your-laptop-ip>:5000` in Chrome, Safari, or Firefox.

### 3. Tap "Scan Wi-Fi"
DeltaFTP will scan the subnet, list all active FTP servers on your network, and display them as visual cards ready for 1-click connection.

---

## 📱 Recommended Mobile FTP Apps

You can use any standard FTP server app on your phones:
1. **[WiFi FTP Server](https://play.google.com/store/apps/details?id=com.medhaapps.wififtpserver)** (by Medha Apps)
   - Lightweight, simple 1-tap start.
   - Runs on port `2121` by default with anonymous or password login.
2. **Solid Explorer**
   - Built-in FTP Server accessible from the Toolbox drawer (port `2121`).
3. **Primitive FTPd** (Available on F-Droid / Google Play)
   - Open-source server running on port `21` or `2221`.
4. **Xiaomi / Redmi / POCO ShareMe (Mi File Manager)**
   - Open File Manager $\rightarrow$ Tap "Share to PC" / "Start" (port `2121`).

---

## 🛠️ Project Structure

```
DeltaFTP/
├── server/
│   ├── src/
│   │   ├── index.js          # Express REST API & static frontend server
│   │   ├── scanner.js        # Ultra-fast concurrent TCP subnet scanner & banner grabber
│   │   ├── ftpManager.js     # basic-ftp client bridge (list, stream, upload, delete)
│   │   ├── storage.js        # Device credential vault persistence
│   │   └── utils/
│   │       └── networkUtils.js # os.networkInterfaces subnet & Wi-Fi detection
│   └── package.json
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx            # Network info & scan trigger
│   │   │   ├── ServerCard.jsx        # Discovered server card with 1-click connect
│   │   │   ├── ConnectModal.jsx      # Manual/configured login dialog
│   │   │   ├── FileExplorer.jsx      # File manager (list/grid, search, breadcrumb)
│   │   │   ├── FilePreviewModal.jsx  # In-browser media player & image viewer
│   │   │   ├── UploadModal.jsx       # Drag & drop upload manager
│   │   │   └── SavedDevicesModal.jsx # Saved device credentials vault
│   │   ├── api/
│   │   │   └── client.js             # Axios API client wrapper
│   │   ├── App.jsx                   # Main orchestrator
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
├── package.json
└── TASK_PLAN.md
```

---

## 🔧 Developer Commands

- `npm run start`: Runs the production server (serves both API and compiled React client on `http://0.0.0.0:5000`).
- `npm run server`: Runs backend with hot-reload (`node --watch`).
- `npm run client`: Runs the frontend in Vite dev mode on `http://localhost:3000` (proxies `/api` to port 5000).
- `npm run build`: Rebuilds the production React bundle into `client/dist`.

---

## 🔒 Security Note
DeltaFTP operates on your private Local Area Network (Wi-Fi / Hotspot). When saving credentials in the vault, they are kept locally in `server/data/devices.json` and never transmitted to any external cloud or third-party servers.
