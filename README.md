<!--
  ========================================================================================
  DeltaFTP - Cross-Device LAN FTP Hub & Auto-Scanner
  Architect & Creator: Dhruv Itwala
  Copyright (c) 2026 Dhruv Itwala. All Rights Reserved.
  Core Signature: DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7
  ========================================================================================
-->

# DeltaFTP - Cross-Device LAN FTP Hub & Auto-Scanner

<p align="center">
  <img src="assets/icon.png" width="128" height="128" alt="DeltaFTP Logo" />
</p>

<p align="center">
  <strong>The automated local FTP hub designed for households and multi-device workspaces.</strong><br>
  Never retype shifting Wi-Fi IP addresses again.
</p>

<p align="center">
  <a href="#-quick-download"><img src="https://img.shields.io/badge/Windows_App-v1.0.0_Setup_%26_Portable-4f46e5?style=flat-square&logo=windows" alt="Windows App" /></a>
  <a href="#-architecture--ownership"><img src="https://img.shields.io/badge/Author-Dhruv_Itwala-emerald?style=flat-square" alt="Author" /></a>
  <img src="https://img.shields.io/badge/Platform-Windows_%7C_Android_%7C_iOS_%7C_macOS-blue?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/Transfer-Direct_Phone--to--Phone-purple?style=flat-square" alt="Dual Pane" />
  <img src="https://img.shields.io/badge/License-MIT-slate?style=flat-square" alt="License" />
</p>

---

## The Problem DeltaFTP Solves

In a home or office with **3 phones and 2 laptops**, mobile FTP apps (_Xiaomi ShareMe, WiFi FTP Server, Solid Explorer, Primitive FTPd_) assign local IP addresses dynamically over DHCP (`192.168.0.159:2026`, `192.168.0.165:2026`, etc.).

Whenever the Wi-Fi disconnects, the router reboots, or DHCP leases change:

- Your phone's IP address changes (`192.168.0.159` -> `192.168.0.183`).
- Legacy FTP clients (FileZilla, WinSCP) disconnect and require you to manually check your phone screen and retype the new host, port, and credentials.
- Transferring a file from Phone A to Phone B requires copying to a PC first, taking up disk space and double the time.

**DeltaFTP solves this entirely:**

1. Sweeps your local Wi-Fi subnet (`192.168.0.0/24`) in **under 2 seconds**.
2. Automatically identifies all active phones and laptops.
3. Attaches saved passwords from its credential vault for **1-Click Connect**.
4. Enables direct **Phone-to-Phone streaming transfer** without using laptop disk space.

---

## Quick Download

| Build Variant                            | Download File                                                      | Description                                                                | Size    | Startup Speed                |
| :--------------------------------------- | :----------------------------------------------------------------- | :------------------------------------------------------------------------- | :------ | :--------------------------- |
| **Windows Setup Wizard** _(Recommended)_ | [`DeltaFTP Setup 1.0.0.exe`](release/DeltaFTP%20Setup%201.0.0.exe) | Full Windows installer with Start Menu & Desktop shortcuts                 | ~119 MB | **Instant (< 500ms)**        |
| **Standalone Portable**                  | [`DeltaFTP 1.0.0.exe`](release/DeltaFTP%201.0.0.exe)               | Single `.exe` requiring zero installation. Ideal for USB drives            | ~107 MB | **~5-8s** (unpacking %TEMP%) |
| **1-Click Security Trust**               | [`Trust-Certificate.bat`](Trust-Certificate.bat)                   | Registers Dhruv Itwala as a trusted publisher & bypasses Smart App Control | ~1 KB   | 1-Click Run                  |
| **Live Showcase Page**                   | [Open Product Showcase](http://localhost:5000/landing)             | Interactive animated landing page with feature previews & live radar       | Web     | Real-time                    |

> **Startup Performance Note:**
>
> - **Use `DeltaFTP Setup 1.0.0.exe` for daily use**: Because files are installed to your disk, the app boots in under **500 milliseconds**.
> - The **Portable `.exe`** must self-extract 110MB of Electron & Node runtime into `AppData\Local\Temp` on every single run, which Windows Defender scans on launch. For instant launch speeds, always use the installed version.

---

## Windows Smart App Control & Code Signing

DeltaFTP executables are digitally signed by **Dhruv Itwala** using an X.509 code signing certificate:

- **Verified Publisher:** `CN=Dhruv Itwala, O=DeltaFTP, OU=Engineering, C=IN`
- **Certificate File:** [`certs/DeltaFTP-Certificate.cer`](certs/DeltaFTP-Certificate.cer)
- **Signature Algorithm:** SHA256 Authenticode

### If Windows Smart App Control or SmartScreen Blocks the App:

Because DeltaFTP is an independent developer application without a commercial \$400/year enterprise certificate, Windows Smart App Control may display:
`"Smart App Control blocked an app that may be unsafe... we could not verify its publisher"`

**How to allow it permanently:**

1. **Option A (Recommended - 1-Click):**
   Double-click [`Trust-Certificate.bat`](Trust-Certificate.bat) in the project folder (or download it from the landing page). It automatically imports Dhruv Itwala into your Windows `TrustedPublisher` and `Root` certificate stores and unblocks the executables.
2. **Option B (Manual):**
   Right-click `DeltaFTP Setup 1.0.0.exe` (or `DeltaFTP 1.0.0.exe`) $\rightarrow$ Click **Properties** $\rightarrow$ Check **"Unblock"** at the bottom $\rightarrow$ Click **Apply**.
3. **Option C (PowerShell):**
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\Install-Certificate.ps1
   ```

---

## Core Capabilities

### 1. Ultra-Fast Subnet Radar Scanner

Auto-detects your primary Wi-Fi interface and concurrently scans all 254 subnet hosts across mobile and desktop ports:

- **Port 2026:** Xiaomi / Redmi / POCO File Manager ("Share to PC")
- **Port 2121:** WiFi FTP Server, Solid Explorer
- **Port 2221:** Primitive FTPd (F-Droid)
- **Port 8021:** Android custom FTP servers
- **Port 21:** Standard desktop FTP (FileZilla Server, IIS, Linux vsftpd)

### 2. Zero-Typing QR Code Instant Pairing

Click **"Phone QR"** in the top navigation bar to generate a pairing QR code. Point your phone camera at your laptop screen to open the DeltaFTP hub immediately on mobile Chrome or Safari without typing IP addresses.

### 3. Dual-Pane Commander Mode (Direct Phone-to-Phone)

Connect two phones simultaneously (e.g., `192.168.0.159:2026` and `192.168.0.165:2026`). Transfer gigabytes of photos, videos, or backups directly between them via Node.js in-memory `PassThrough` streams with **zero laptop disk storage**.

### 4. Smart Credential Vault

Save credentials with friendly labels (_"Dhruv's Phone"_, _"Office Laptop"_). When a phone's IP shifts on the Wi-Fi network, DeltaFTP matches the device by hardware/banner signature and auto-fills credentials for 1-Click Connect.

### 5. Batch Operations & Download Folder as ZIP

Select multiple files or folders across checkboxes and click **"Download ZIP"**. DeltaFTP compresses and streams the remote files on the fly into a single `.zip` archive.

### 6. Gallery Mode & Lightbox

Switch between **List View**, **Grid View**, and **Gallery View**. Tap any image to launch the fullscreen lightbox with arrow key navigation (`<-` / `->`), Zoom In/Out, and 90° image rotation.

### 7. Sticky Background Audio Player

Click any audio file (`.mp3`, `.wav`, `.ogg`, `.flac`, `.m4a`) to start playing. Automatically queues all songs in the folder into a playlist. Continue browsing other folders, editing code, or uploading files without interrupting the music.

### 8. Live Device Heartbeat & Sleep Detector

Periodically pings mobile FTP ports every 14 seconds to detect when an Android device pauses background network tasks due to screen-off or battery saver mode, displaying a real-time status badge (`Active 14ms` vs `Sleep Mode`).

### 9. In-Browser Code & HTML Editor

Preview, inspect, and edit code, HTML, JSON, Markdown, and text files directly in the browser with line numbers and `Ctrl+S` instant saving back to the remote FTP server.

---

## Architecture & Technology Stack

```mermaid
flowchart TD
    subgraph LAN["Local Wi-Fi Subnet (192.168.0.0/24)"]
        P1["Phone 1 (192.168.0.159:2026)"]
        P2["Phone 2 (192.168.0.165:2026)"]
        P3["Phone 3 (192.168.0.180:2121)"]
        L2["Laptop 2 (192.168.0.149:21)"]
    end

    subgraph Host["Host Laptop (192.168.0.154)"]
        subgraph DeltaFTP["DeltaFTP Hub (Port 5000)"]
            Scanner["High-Speed Subnet Scanner"]
            FTPMgr["basic-ftp & Stream Manager"]
            Express["Express REST API"]
            ReactUI["React + Tailwind UI (Vite)"]
            Electron["Electron Windows Desktop Shell"]
        end
    end

    Scanner -->|TCP Probe 2026, 2121, 21| LAN
    FTPMgr <-->|Dual-Pane Stream Pipe| P1
    FTPMgr <-->|Dual-Pane Stream Pipe| P2
    ReactUI <-->|REST & Streams| Express
    Electron --> ReactUI
```

- **Frontend:** React 18, Tailwind CSS, Lucide Icons, Vite
- **Backend:** Node.js, Express, `basic-ftp`, `archiver`, `multer`
- **Desktop Packaging:** Electron 45, `electron-builder` (NSIS Installer + Portable Executable)
- **Local Storage:** `%APPDATA%\DeltaFTP\data\devices.json` (survives app updates and reboots without permission errors)

---

## Developer Setup & Running from Source

### Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)

### Installation

```bash
git clone https://github.com/dhruvitwala/deltaftp.git
cd DeltaFTP
npm run install:all
```

### Running Locally

```bash
# Starts both the Express backend and serves the frontend on http://localhost:5000
npm start
```

Access DeltaFTP at:

- **Local machine:** `http://localhost:5000`
- **Mobile devices on Wi-Fi:** `http://<your-laptop-ip>:5000`
- **Product Landing Page:** `http://localhost:5000/landing`

### Deploying the Product Launcher Page to Vercel

The animated product showcase & launcher page is completely ready for **1-click Vercel deployment**:

1. **Import Repository to Vercel:**
   - In your Vercel Dashboard, click **Add New...** $\rightarrow$ **Project**.
   - Select the `DeltaFTP` repository.
2. **Configure Root Directory:**
   - Set **Root Directory** to `launcher` (or leave as root, as both have configured `vercel.json`).
   - Framework Preset: **Other** (Static HTML).
3. **Deploy:**
   - Click **Deploy**. Vercel will instantly launch your live landing page with clean URLs, security headers, and static download rewrites for the public certificate and trust script!

---

### Running the Desktop App

```bash
npm run electron
```

### Building the Windows `.exe` Binaries

```bash
# Build both the Windows Setup Wizard and the 1-File Portable .exe:
npm run dist

# Binaries will be output to the release/ directory:
# release/DeltaFTP Setup 1.0.0.exe
# release/DeltaFTP 1.0.0.exe
```

---

## Security & Privacy

DeltaFTP is strictly a **Local Area Network (LAN) Hub**:

- **Zero Cloud Uploads:** No file data ever leaves your local Wi-Fi router.
- **No Third-Party Analytics:** DeltaFTP does not contain telemetry, tracking pixels, or external tracking scripts.
- **Local Credential Storage:** Saved FTP credentials remain stored locally on your machine in `%APPDATA%\DeltaFTP\data\devices.json`.

---

## Author & Ownership Notice

**DeltaFTP** was designed, architected, and engineered by **Dhruv Itwala**.

- **Author & Creator:** Dhruv Itwala
- **Contact:** `dhruv@itwala.dev`
- **Ownership Signature:** `DHRUV-ITWALA-DELTAFTP-CORE-AUTH-9X29A7`
- **Copyright:** Copyright © 2026 Dhruv Itwala. All Rights Reserved.

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
All original architecture, core brand naming, and landing page designs are the intellectual property of **Dhruv Itwala**.
