# TechFlex Toolkit (local copy)

A copy of [TechFlex Toolkit](https://github.com/dor2500/TechFlex-Toolkit) by dor2500, for running on a Windows PC without fetching the latest code from the author each time.

| Item | What it is |
| --- | --- |
| `Start-TechFlex.cmd` | Starts the local copy |
| `app/` | The toolkit's PowerShell scripts, version 1.18.0, unmodified |
| `index.html` | The project's web page in a dark academia theme |

## Run it

1. Copy the whole `techflex-toolkit` folder to a Windows 10 or 11 PC, or a USB stick. If you downloaded a ZIP, extract it first.
2. Double-click `Start-TechFlex.cmd` and accept the administrator prompt.
3. To list the 582 Pro tools without opening the window, run `powershell -ExecutionPolicy Bypass -File app\TechFlex-Toolkit.ps1 -ProList`.

Starting it needs no download. Installing software, Office or Windows does, unless you prepare first: on a PC with internet, select apps and use **Download for Offline**. Installers are saved in `app/OfflineApps`, `app/OfflineOffice` and `app/OfflineISOs`. Git ignores those folders, so they stay on that PC or USB stick.

The buttons and commands on `index.html` still download from the original author. Use `Start-TechFlex.cmd` for this copy.

## Code review, December 2026

Reviewed at commit `13cf0c3` by searching all the scripts for risky patterns and reading the startup, download, AI and scheduled-task code. It was not a line-by-line audit of all 21,000 lines, and the window has not been tested on Windows.

Found no obfuscated code, telemetry, hidden uploads or bundled programs. Office setup files and the Windows ISO script are signature-checked before they run.

Take care with these:

- **It runs as administrator.** 294 of the Pro tools change the PC, and some erase disks. Read the plan or use the dry run first.
- **Chris Titus WinUtil button** (System Tools) downloads and runs whatever that separate project currently publishes. It is not part of this copy.
- **New local admin:** leaving the password empty creates an administrator account with no password.
- **Wi-Fi and key exports** save passwords and licence keys as readable files. Delete them from a customer's PC afterwards.
- **Offline installers** run without a signature check, so only put files you trust in `app/OfflineApps`.
- **Plugins:** any `.ps1` in `app/plugins` runs at startup.
- **Pi agent** sends your question and check results to the AI provider you choose. It is off until you use it.
- **Customer accounts and data:** some tools read saved passwords or unlock accounts. Use them only on PCs you are authorised to service.

## Updating

This copy does not update itself. To update, review the new upstream version, then replace `TechFlex-Toolkit.ps1`, `modules`, `languages` and `assets` in `app/`.

## Licence and changes

TechFlex Toolkit is licensed under AGPL-3.0 (see `LICENSE`). `app/` holds the upstream files unchanged, without the EXE build files, tests and online launchers. Added here in December 2026: `Start-TechFlex.cmd`, this README, the `.gitignore` and `.gitattributes` files, and the restyled web page (styling, fonts and a footer note).

The page's main video streams from the original site. Its fonts are Cormorant Garamond, EB Garamond and Frank Ruhl Libre, under the SIL Open Font License (see `fonts/`).
