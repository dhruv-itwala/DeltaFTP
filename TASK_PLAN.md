# Project Plan: DeltaFTP (MERN Local Area Network FTP Hub)

## Goal & Architecture Summary
- **Objective:** Provide a centralized, cross-platform web file hub that auto-scans the local Wi-Fi subnet to instantly discover dynamic mobile & laptop FTP servers (`ftp://192.168.xx.xx:xxxx`), allows one-click credentialed access, and provides a full-featured web file manager (browse, upload, download, preview, stream).
- **Backend Stack:** Node.js, Express, `basic-ftp` (robust FTP client protocol), native `net.Socket` (high-speed concurrent subnet scanner with banner grab), JSON/file-based persistent credential storage.
- **Frontend Stack:** React (Vite), Tailwind CSS, Lucide Icons, Axios.
- **Constraints:** Must handle changing Wi-Fi networks (DHCP IP reassignments), non-standard mobile FTP ports (21, 2121, 2221, 8021), touch-friendly responsive UI for phones and laptops, and streaming media support without full-file buffering.

---

## Task Checklist
- [x] Task 1: Repository Scaffolding & Git Initialization
  - *Action:* Initialize git repository, configure root project `package.json`, create directory layout for `server` and `client`.
  - *Verification:* Git repo initialized, project root scripts configured.
  - *Note:* Configured root `package.json` with multi-tier scripts and `.gitignore`.
- [x] Task 2: Backend Architecture & High-Speed LAN FTP Scanner Engine
  - *Action:* Implement network interface auto-detection (`os.networkInterfaces`), concurrent subnet IP/port scanning (ports 21, 2121, 2221, 8021) with TCP banner grabbing, and API endpoint `/api/scan`.
  - *Verification:* Unit test or curl scan on local network returns active interfaces and responds within 2-3 seconds.
  - *Note:* Verified 508 targets scanned in <2s, mock FTP server banner grabbed and device inferred in 3ms.
- [x] Task 3: Backend Credential Vault & FTP Proxy Gateway
  - *Action:* Build persistent device credential store (`server/src/storage.js`) and complete FTP operations service (`basic-ftp`) for listing directories, file streaming (download/inline preview), file upload, deletion, rename, and directory creation.
  - *Verification:* Endpoints `/api/ftp/connect`, `/api/ftp/list`, `/api/ftp/download`, `/api/ftp/upload`, `/api/devices` tested and functional.
  - *Note:* Persistent JSON storage implemented with banner matching to auto-pair credentials when device IP changes.
- [x] Task 4: Frontend Scaffolding with React, Vite & Tailwind CSS
  - *Action:* Scaffold client application using Vite React, configure Tailwind CSS, install icons (`lucide-react`) and HTTP client (`axios`).
  - *Verification:* Client builds cleanly (`npm run build` succeeds).
  - *Note:* Configured Vite with proxy to Express backend, custom dark theme and responsive typography.
- [x] Task 5: Frontend UI — Scanner Dashboard & Server Cards
  - *Action:* Build responsive Navbar (current Wi-Fi IP/subnet info, Quick Scan button), Server Discovery Grid, Server Cards with live latency and banner badges, and Connect Modal with Saved Credentials support.
  - *Verification:* Visual components render correctly with state management.
  - *Note:* Tested discovery cards, saved credentials vault modal, manual IP prober.
- [x] Task 6: Frontend UI — Full-Featured Web File Explorer & Media Viewer
  - *Action:* Implement directory navigation (breadcrumbs, search, sort, grid/list view), drag-and-drop file uploader with progress, file download, file delete/rename, and media preview modal (images, audio, video streaming, text files).
  - *Verification:* Seamless file browsing and actions tested against simulated or live FTP.
  - *Note:* Full inline media streaming for images, video, audio, syntax code viewer, and direct download attachments.
- [x] Task 7: Production Integration, Cross-Device Polish & Verification
  - *Action:* Wire client build to server static hosting so a single command (`npm start`) serves both the API and Web UI on local network (e.g. `http://0.0.0.0:5000` accessible to all 3 phones and 2 laptops), add documentation (`README.md`).
  - *Verification:* Full end-to-end build and launch test passes.
  - *Note:* Production build tested on port 5055 with successful API and SPA verification. README.md created with complete multi-device guide.

## Notes & Discoveries
- *(Logged during execution)*
