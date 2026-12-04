# Fieldbench

Fieldbench is a local Android inspection workbench for a technician and an authorized handset. Run the offline demo to explore a simulated routine inspection and a simulated hot, low-storage handset. The live workspace starts with real device discovery and waits for an explicit inspection.

## Start on Windows

1. Extract the entire ZIP to a folder.
2. For a demo, open **Fieldbench-Demo.html** in a current desktop browser with JavaScript and local storage enabled. Choose a handset and click **Run inspection**.
3. For a real handset, install Node.js 22 or newer and Android SDK Platform Tools. Add the directory containing adb.exe to PATH or set ADB_PATH to the full executable path. Check `node --version` and `adb version` in a new terminal.
4. Enable USB debugging on the handset, connect a data cable, unlock the screen and approve the workstation fingerprint. Run `adb devices -l` and check that its state is **device**.
5. Double-click **Start-Fieldbench.cmd**. Keep its terminal open. If the browser does not open, use the full private link printed there. Closing the server ends that session.

On macOS and Linux, run `node server.mjs --open` in the extracted directory. There are no npm packages to install. The server listens on 127.0.0.1, port 8765. PORT changes the web port. ADB_SERVER_PORT changes the local ADB server port, which defaults to 5037. Use the same web port and browser profile to reopen saved reports.

The Windows launcher checks for Node.js beside the launcher, in the standard installation folder, and on PATH. If you already have a portable copy elsewhere, set `FIELDBENCH_NODE` to the full path of its `node.exe` before running the launcher.

## Use at the bench

Select the handset, run an inspection and read the evidence beside each finding. Under **Hardware checks**, perform the named task on the handset and record what you observed. **Live monitor** periodically samples the selected metric and retains up to 120 samples in memory. **Software inventory** lists packages and declared features on request.

Under **Job reports**, enter a job number, inspection stage and technician observations. Save before switching devices, refreshing the page or disconnecting. Capture a second report after repair, then compare the two from the report preview. Print to A4 or choose your browser's Save as PDF destination. CSV, JSON and HTML exports are available from a saved report.

## Connection troubleshooting

On the hosted USB site, open **USB connection log** to see whether the browser claimed the interface, the phone sent an ADB challenge, and the browser tried a saved key or sent its public key. USB setup allows 8 seconds and authentication allows 30 seconds. After a successful cleanup, choose **Connect Android** again to retry.

For the native ADB fallback, close the hosted tab to release USB, then start **Start-Fieldbench.cmd**. Open the private session link from the launcher and choose the authorized handset. The hosted page and the local workstation app have separate browser storage and authorization keys.

| Symptom | Action |
| --- | --- |
| ADB executable missing | Verify the Platform Tools installation and ADB_PATH. Restart the launcher after changing PATH. |
| Empty list | Try another known data cable and USB port. Confirm debugging is enabled. On Windows inspect Device Manager for the Android ADB interface and install the manufacturer's USB driver if needed. |
| Unauthorized | Unlock the handset and approve the computer fingerprint. Check the device selector again. |
| Offline | Reconnect the cable. Confirm that the same ADB executable and server port are used by your terminal and Fieldbench. |
| Wireless handset missing | On a supported handset, enable wireless debugging. Use Platform Tools to pair using the displayed pairing address and code, then connect using the displayed debugging address. Verify the handset with adb devices -l. |
| Session link expired | Use the complete link from the currently running launcher. |
| Probe unavailable | Expand the evidence, check authorization and repeat. Android and OEM builds expose different readings. |

Official setup references: [Android Debug Bridge](https://developer.android.com/tools/adb) · [Windows OEM USB drivers](https://developer.android.com/studio/run/oem-usb).

## Compatibility and interpretation

| Capability | Offline HTML | Native ADB | Basis |
| --- | --- | --- | --- |
| Discovery and switching | Two fixture profiles | USB and previously connected wireless devices | Local ADB daemon; authorized state required for inspection |
| Battery, memory, storage, build information | Simulated | Subject to available probes | Android-reported values; unknown readings stay unavailable |
| CPU, memory and temperature trends | Simulated | Subject to OS access | CPU busy percentage needs two readable /proc/stat samples |
| Physical component checks | Practice observations | Technician observations | The technician performs the actions on the handset |
| Job records and exports | Separate demo history | Local live history | Browser storage and print support |

The four automated checks screen reported battery level, battery temperature, free space on /data and available memory. The temperature review band is below 0 °C or at least 45 °C. Storage and memory trigger review below 10% available. These thresholds prompt follow-up. A single sample cannot establish battery degradation, permanent memory pressure or a need for replacement. Coverage counts conclusive automated and manual results out of 16 checks. There is no aggregate device-health score.

## Development and API

To build the hosted USB site, run `pnpm install --frozen-lockfile --ignore-scripts`, then `pnpm build`. This bundles the pinned WebADB packages together so the browser loads one copy of their shared packet-stream code. The native launcher and offline demo have no package-install step.

- **server.mjs** serves the interface and runs fixed, device-specific ADB probes using argument arrays. Each probe has an output bound and timeout. Requests for a busy device return HTTP 429.
- **engine.mjs** defines the probe catalog, permitted properties, telemetry parsing and diagnostic rules.
- **web/app.mjs** owns session state, manual observations, monitoring and report exports. **web/demo.mjs** supplies the isolated fixture profiles.
- Rebuild the portable demo with `node build-demo.mjs`. Run `node --test test/bench.test.mjs test/demo.test.mjs` for logic, handler and bundled workflow tests. The optional Chrome workflow script is `node test/browser.mjs`.

All API endpoints use GET with the session bearer token. GET /api/devices returns opaque device IDs, models and authorization states. GET /api/{id}/inspect, /monitor and /inventory return a timestamp, readings, available evidence and per-probe errors. A disconnected or unauthorized selection returns 409. Service or probe failures can return 503.

## Privacy and release limits

The service checks Host and Origin, requires a fresh session token for API access, and exposes a fixed read-only command list. Device serials are replaced with session-scoped IDs. Reports may contain any customer details the technician deliberately enters. They are stored unencrypted in that browser profile. Export records you need before using **Delete report history**. Downloaded reports are managed separately.

Six automated checks passed using fixture readings, the in-process HTTP handler and a lightweight simulated document. Physical handsets, end-to-end browser rendering, printer output, wireless pairing and OEM compatibility still require workstation verification. Browser-to-USB transport, Android companion software, interactive ADB management and screen mirroring are outside this release. The next validation priority is repeating the same pre/post inspection on multiple real OEM handsets and testing driver recovery, print layout and restricted probes.
