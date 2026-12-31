# myUSCIS Viewer

[中文说明](../README.md)

An unofficial userscript with a Chinese and English interface for reviewing your own case details on myUSCIS. Tested on synthetic fixtures only. Rely on official notices for decisions.

[Install or download the latest script](https://github.com/hyy369/myuscis-viewer/releases/latest/download/myuscis.user.js) · [Preview with synthetic data](preview.png)

For the unreleased v0.5.0, install your local copy of `src/myuscis.user.js` manually. The download link points to the published version.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) from your browser's extension store.
2. On Chrome or Edge, open `chrome://extensions` or `edge://extensions`. Open Tampermonkey **Details** and enable **Allow User Scripts**. See [permission help](https://www.tampermonkey.net/faq.php?ext=iikm&q=Q209) if the switch is missing.
3. Open [the script](../src/myuscis.user.js), click **Raw** on GitHub, then **Install** in Tampermonkey. If you see code, copy the entire file. Open Tampermonkey → **Create a new script**, replace the template and save with Cmd+S or Ctrl+S. To upgrade manually, edit your existing copy.
4. Sign in to [myUSCIS](https://my.uscis.gov/) and reload **Your Cases**. Click **Case API** beside **Case Actions**, or use the bottom-right button, enter your receipt number and press **读取** (Load).

## Controls

- **刷新本案** refreshes one case. **刷新全部** loads all recognized cases sequentially. Recognized cases load automatically, one at a time, without polling.
- English is the default. Select **中文** to switch to Chinese. Your preference is saved locally. Choose at least two cases to compare 14 fields. **Differences only** hides matching rows. A dash indicates unavailable information.
- **时区** selects UTC, local or US Central time. **发生** means occurred. **记录** means recorded.
- **官网记录** shows currently loaded official status or history rows. **完整 JSON** opens the full response. Copying it includes personal information.
- **关闭并清空** clears results and cancels reads. Disable or delete the script in the Tampermonkey dashboard and reload the page to remove it.

The green **Case Approved (inferred)** badge requires both an SA event and a boolean `closed: true` on the same case. SA is a project interpretation. LDA means **Card Produced** and does not indicate mailing. Use the demo selector to try these combinations.

A purple **Possible silent update** appears in the overview and details when the case update is at least **10 minutes** later than the latest event timestamp. Recording time is used if the occurrence timestamp is unavailable. This project-defined threshold is a timing comparison only. Code labels use [NIEM 5.0](https://niem.github.io/model/5.0/scr/BenefitDocumentStatusCategoryCodeSimpleType/) as a reference. Their meaning in this endpoint is unverified.

Requests use your existing session on the same origin. Only the language preference is saved locally. Other scripts on the page may see displayed data. Never share case responses, receipts, credentials or screenshots in issues.

To test without signing in, extract the source archive and open [tests/demo.html](../tests/demo.html). Look for **PASS**. All demo responses are synthetic.
