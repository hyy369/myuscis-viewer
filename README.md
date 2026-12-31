# myUSCIS Viewer

[简体中文](docs/README.zh-CN.md) · [Changelog](CHANGELOG.md) · [Try the offline demo](#offline-demo) · [MIT License](LICENSE)

Compare cases, see when events occurred and when they were recorded, and inspect both API responses directly on your myUSCIS dashboard. The script uses your existing login. No API key is needed.

> This unofficial project is independent of USCIS. Use it only with your own account. Version 0.6.1 has been tested with synthetic data only. Rely on official USCIS notices for decisions.

**Already have Tampermonkey?** [Install myUSCIS Viewer](https://raw.githubusercontent.com/hyy369/myuscis-viewer/main/src/myuscis.user.js). If the file downloads instead of opening in Tampermonkey, follow the [manual installation steps](#manual-installation-and-upgrades).

## Install

1. **Add the extension.** Open [Tampermonkey](https://www.tampermonkey.net/) on your computer, select your browser, click **Download**, then confirm installation in the extension store.
2. **Allow user scripts.** In Chrome, enter `chrome://extensions` in the address bar. In Edge, enter `edge://extensions`. Find Tampermonkey, open **Details** and enable **Allow User Scripts**. If the switch is missing, see [Tampermonkey’s permission guide](https://www.tampermonkey.net/faq.php?ext=iikm&q=Q209). Firefox users can skip this step.
3. **Install the script.** Open [myuscis.user.js](src/myuscis.user.js) on GitHub and click **Raw**. When Tampermonkey opens, check that the name is **myUSCIS JSON Viewer (unofficial)** and click **Install**. If you see code or a downloaded file, follow the manual steps below.
4. **Check the dashboard.** Sign in to [myUSCIS](https://my.uscis.gov/) and refresh **Your Cases**. Look for **Case overview**. Select **View details** or click **Case API** beside **Case Actions** to see the timeline.

### Manual installation and upgrades

1. Open [the script](src/myuscis.user.js) in a text editor and copy the entire file, starting with `// ==UserScript==`. Extract ZIP archives first.
2. Click the extensions icon in your browser toolbar, then **Tampermonkey → Create a new script**. If upgrading, open the existing script in the Tampermonkey dashboard.
3. Select everything in the editor and paste the copied code. Save with **⌘S** on Mac or **Ctrl+S** on Windows. Enable only one copy and refresh myUSCIS.

### Automatic updates

Version 0.6.1 replaces the withdrawn v0.6.0 release. If you installed an earlier version, [install v0.6.1 or later once](https://raw.githubusercontent.com/hyy369/myuscis-viewer/main/src/myuscis.user.js) and confirm **Update** in Tampermonkey. Keep only one copy enabled.

Tampermonkey checks the [script on the main branch](https://raw.githubusercontent.com/hyy369/myuscis-viewer/main/src/myuscis.user.js) for a higher version and downloads updates from the same address. Update frequency and confirmation prompts depend on your Tampermonkey settings. The update check does not send case data to GitHub.

## Preview

![Case overview and comparison using two synthetic cases](docs/preview.png)

## Using the viewer

| Task | What to do |
| --- | --- |
| Open a case | Select **View details**. If a case is missing, click **Case API** in the lower-right corner, enter the receipt number (three letters and ten digits) and select **Load**. |
| Refresh | Cases load automatically, one at a time, without polling. Use **Refresh case** or **Refresh all** for a new reading. |
| Compare | Select at least two cases to compare 17 fields. **Differences only** hides matching rows. A dash marks an unavailable value. |
| Switch languages | English is the default. Select **中文** for Chinese or **English** to switch back. Official text and JSON stay in their original language. |
| Read timestamps | Choose UTC, local time or US Central time under **Time zone**. **Occurred** and **Recorded** show separate timestamps. Date-only fields keep their original day. |
| Inspect a response | Open **Full JSON**, select an endpoint, and search for a field or value. **Copy full JSON** includes personal information. |
| Clear results | **Close and clear** cancels pending reads and clears the displayed results. Saved history and clipboard contents remain. |

### Reading status and event labels

The viewer requests `/cases/` and `/case_status/` sequentially, validates the receipt on each response and provides separate **Full JSON** views. Expand **Official description and history** for current and historical text. Dated milestones supplement missing timeline entries. Dates without a zone retain their original display and are sorted approximately.

An explicit approval in the current title takes priority. An approval found only in history is labeled as historical. An SA event with `closed: true` is an inference only when the current status does not conflict. SA is a project interpretation. LDA means **Card Produced** and does not indicate mailing. Use the demo selector to try these combinations.

A purple **Possible silent update** appears in the overview and details when the case update is at least **10 minutes** later than the latest event timestamp. Recording time is used if the occurrence timestamp is unavailable. This project-defined threshold is a timing comparison only. Code labels use [NIEM 5.0](https://niem.github.io/model/5.0/scr/BenefitDocumentStatusCategoryCodeSimpleType/) as a reference. Their meaning in this endpoint is unverified.

## Jurisdiction changes

Jurisdiction is the code reported by USCIS. It does not establish a physical location. Enable **Save jurisdiction changes for this case on this device** in the detail panel. This separate, opt-in setting stores codes and observation times under a receipt digest. The first code sets a baseline. JUR entries show when a change was observed, not when a transfer occurred. Missing codes are ignored. Pause and resume to reset the baseline, or delete this history independently. Try changing the office selector in the demo.

## Local silent update history

Open **View details → Silent update history** and enable **Save silent updates for this case on this device**. This is off by default for each case. Tampermonkey may request permission to read, write and delete script values when installing or upgrading.

The event timeline shows current and saved inferences as purple **SU** rows, sorted by case update time. Matching timestamps appear once. API event counts and raw JSON remain unchanged.

The current qualifying update is saved immediately. Each successful read checks for a new timestamp. A later event will not remove earlier observations. Missed updates cannot be recovered. Each entry keeps the case update time, latest event time at observation and first seen time. A receipt digest identifies the case. This is not encryption. No raw receipt, names or JSON are stored in history.

Uncheck to pause. Closing the panel keeps history. Select **Stop and delete history for this case** to erase it. Clearing extension data or uninstalling may remove saved entries. The offline demo simulates storage in memory and resets on reload.

## Privacy

Requests use your existing session on the same origin. The script does not send case data to the author, GitHub or third parties. Only the language preference is saved by default. Other scripts on the page may see displayed data. Never share case responses, receipt numbers, credentials, screenshots or network captures in issues.

## Troubleshooting

- **No buttons appear.** Check that the address starts with `https://my.uscis.gov/account/`, confirm Tampermonkey has site access and repeat step 2 of [Install](#install). Refresh the page.
- **HTTP 401 or 403.** Sign in again and check that the receipt belongs to the account. Responses with mismatched receipts are hidden.
- **HTTP 429.** Wait before refreshing again.
- **Disable or uninstall.** In the Tampermonkey dashboard, turn off the script or click the trash icon. Refresh the page.

## Offline demo

Extract the source ZIP and open [tests/demo.html](tests/demo.html). Look for **PASS**, then try the sample cases. No extension or login is required. Use synthetic data only. Reloading resets the demo history.

## Development

Edit [src/myuscis.user.js](src/myuscis.user.js) directly. No build step is required. Reload the demo to run the [regression tests](tests/check.js). Update the script version and [changelog](CHANGELOG.md) for each release.
