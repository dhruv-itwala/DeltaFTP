# Project Plan: DeltaFTP (MERN Local Area Network FTP Hub)

<!--
  DeltaFTP - Engineered by Dhruv Itwala
  Copyright (c) 2026 Dhruv Itwala. All Rights Reserved.
-->

## Goal & Architecture Summary

- **Objective:** Centralized, cross-platform local web hub and desktop application that auto-scans the local Wi-Fi subnet to instantly discover dynamic mobile & laptop FTP servers (`ftp://192.168.xx.xx:xxxx`), allows one-click credentialed access, and provides a full-featured web file manager with phone-to-phone dual pane commander transfer.
- **Creator & Author:** Dhruv Itwala
- **Backend Stack:** Node.js, Express, `basic-ftp` (robust FTP client protocol), native `net.Socket` (high-speed concurrent subnet scanner with banner grab), JSON/file-based persistent credential storage.
- **Frontend Stack:** React (Vite), Tailwind CSS, Lucide Icons, Axios.
- **Desktop Distribution:** Electron 45, `electron-builder` (NSIS Installer `DeltaFTP Setup 1.0.0.exe` and 1-File Standalone Portable `DeltaFTP 1.0.0.exe`).

---

## Task Checklist

- [x] Task 1: Repository Scaffolding & Git Initialization
- [x] Task 2: Backend Architecture & High-Speed LAN FTP Scanner Engine (Subnet sweep in <2s, Port 2026/2121/21/2221)
- [x] Task 3: Backend Credential Vault & FTP Proxy Gateway (Saved Profiles & Banner Matching)
- [x] Task 4: Frontend Scaffolding with React, Vite & Tailwind CSS
- [x] Task 5: Frontend UI - Scanner Dashboard & Server Cards
- [x] Task 6: Frontend UI - Full-Featured Web File Explorer & Media Viewer
- [x] Task 7: Production Integration & Cross-Device LAN Polish
- [x] Task 8: Impeccable Light Theme Redesign & Real-Time Byte Upload Tracking
- [x] Task 9: Dual-Pane Commander, Batch ZIP Download, Gallery Lightbox, Sticky Music Player, Android Sleep Detector, Multi-Session Tabs & Reload Persistence
- [x] Task 10: Standalone Windows .exe Desktop Packaging (NSIS Installer & 1-File Portable Executable)
- [x] Task 11: High-Conversion Product Landing Page & Downloads Hub with Dhruv Itwala Ownership Metadata Watermarks
