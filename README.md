<div align="center">

<img src="extension/icons/icon-128.png" width="96" height="96" alt="Taghvim icon">

# Taghvim · تقویم

**The Jalali, Gregorian and Hijri calendars on your new tab page, with the holidays of Iran or Spain and a new photo each day.**

[Firefox](https://addons.mozilla.org/firefox/addon/taghvim/) · [Chrome](https://chromewebstore.google.com/detail/gmcgkcanpnincmgdneigbjnmmjgogogl) · [Edge](https://microsoftedge.microsoft.com/addons/detail/gfoheflacebehebhbmomjnhjjmdfapgb) · [Releases](https://github.com/1995parham/taghvim/releases/latest)

[![ci](https://github.com/1995parham/taghvim/actions/workflows/ci.yml/badge.svg)](https://github.com/1995parham/taghvim/actions/workflows/ci.yml)
[![latest release](https://img.shields.io/github/v/release/1995parham/taghvim?label=latest&color=e2574c)](https://github.com/1995parham/taghvim/releases/latest)
[![license](https://img.shields.io/github/license/1995parham/taghvim?color=4c1)](LICENSE)

<img src="docs/screenshot-es.jpg" alt="Taghvim in Spanish: the clock, today's date in three calendars, the upcoming events and the month view" width="880">

</div>

## ✨ What it does

- 🗓️ **Three calendars at once.** Today's date in the Jalali, Gregorian and Hijri calendars, with a clock and your time zone.
- 🔀 **Your main calendar.** The month view uses the Jalali, the Gregorian or the Hijri calendar, and each day also shows its day number in a second calendar.
- 🇮🇷 🇪🇸 **The holidays of Iran, of Spain, or of both.** Spain includes the holidays of Catalonia and Barcelona. Holidays are red, and a countdown shows the days to the next one.
- 📋 **Events with details.** Click a day to read its events, each with a short description and an image. The next 60 days are listed under today's date.
- 🔁 **A date converter.** Type a date in one calendar and see the same day in the other two.
- ⌨️ **Keyboard and copy.** Move through the days with the arrow keys, and click a date to copy it.
- 🏞️ **A new photo each day**, of Barcelona and Catalonia, with its place and its credit.
- 🌐 **Persian, English and Spanish.** Persian is right to left, with Persian digits.
- ⚡ **Fast and offline.** The page shows from the computer in less than 0.1 s, then checks GitHub for new holidays in the background.

| فارسی | English |
| :---: | :---: |
| ![Taghvim in Persian](docs/screenshot-fa.jpg) | ![Taghvim in English](docs/screenshot-en.jpg) |

## 📦 Install

| Browser | Where |
| --- | --- |
| 🦊 Firefox 140 or later | [addons.mozilla.org](https://addons.mozilla.org/firefox/addon/taghvim/) |
| 🌐 Chrome | [Chrome Web Store](https://chromewebstore.google.com/detail/gmcgkcanpnincmgdneigbjnmmjgogogl) |
| 🟦 Edge | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/gfoheflacebehebhbmomjnhjjmdfapgb) |
| 🧭 Safari | Build it from the source (see below) |

The stores update the extension themselves. A new version can come some days after its GitHub release, because each store reviews it first. New holidays and photos do not wait for a review: the extension reads them from GitHub.

<details>
<summary><b>Other ways to install</b></summary>

<br>

**Firefox, from a file.** Download `taghvim-<version>-signed.xpi` from the [latest release](https://github.com/1995parham/taghvim/releases/latest) and open it in Firefox. This install updates itself from GitHub.

**Chrome or Edge, unpacked.** Unzip `taghvim-chrome-<version>.zip` to a folder that you keep. Open `chrome://extensions`, turn on "Developer mode", click "Load unpacked" and select the folder. This install does not update itself.

**Safari.** Install Xcode, run `./scripts/build.sh safari`, open the project in `dist/safari` and run it. Then turn on the extension in Safari → Settings → Extensions. For an unsigned build, first turn on Develop → Allow Unsigned Extensions.

**From the source.** In Chrome, "Load unpacked" with the `extension/` folder. In Firefox, open `about:debugging#/runtime/this-firefox` and "Load Temporary Add-on" with `extension/manifest.json`.

</details>

## 🧭 Use it

Open a new tab. If the browser asks whether to keep the changed new tab page, keep it.

| To | Do this |
| --- | --- |
| See the events of a day | Click the day in the month view |
| Change the month | Click ‹ or ›; "Today" comes back to today |
| Use the keyboard | Click the page first, because a new tab starts in the address bar. The arrow keys move by a day or a week, Page Up and Page Down by a month, and T goes to today |
| Copy a date | Click the date under the month view, or a result of the converter |
| Convert a date | Click ⇄, select a calendar and type a date such as `1405/09/16` or `2026/12/07` |
| See another photo | Click ‹ or › in the corner of the photo; the choice stays for the rest of the day |
| Get new holidays now | Click ⟳ |
| Change the settings | Click ⚙ |

## ⚙️ Settings

Each change is saved at once, and open new tabs show it immediately.

| Setting | Choices |
| --- | --- |
| Language | Persian, English or Spanish |
| Main calendar | Jalali, Gregorian or Hijri. "Auto" is Jalali in Persian and Gregorian in the other languages |
| Events | Iran, Spain or both. "Auto" is Spain in Spanish and Iran in the other languages. The Iranian week starts on Saturday, the Spanish week on Monday |
| Calendars | Show or hide each calendar beside the main calendar |
| Digits and clock | Persian or Latin digits; a 24-hour or 12-hour clock |
| New tab | The daily photo or a plain background, a search box that uses the default search engine of your browser, and your most visited sites |
| Data source | The GitHub repository of the holidays and photos, for a fork |

## 🗃️ Holidays and photos

The holidays, their descriptions and the photos are in a separate public repository, [1995parham/taghvim-data](https://github.com/1995parham/taghvim-data). To correct a holiday or add a photo, open a pull request there; its [CONTRIBUTING.md](https://github.com/1995parham/taghvim-data/blob/main/CONTRIBUTING.md) explains how. A change there reaches every installed extension without a new version.

The page shows the place and the credit of each photo. The photo licenses require the credit, so do not remove it.

## 🔐 Privacy

Taghvim collects no personal data. It needs the `storage` permission for the settings and the saved data, and the `search` permission to search with the default engine of your browser. It asks for `topSites` only if you turn on the most visited sites. The [privacy policy](PRIVACY.md) lists what stays in the browser and which requests the page makes.

## 🧑‍💻 Development

```bash
git clone git@github.com:1995parham/taghvim.git && cd taghvim
git clone git@github.com:1995parham/taghvim-data.git data-repo   # optional: local data
npm ci && npm run lint && npm test
python3 -m http.server 8000
```

Then open `http://localhost:8000/tests/preview.html?lang=es&date=2026-09-11` to see the page without an install. There are no libraries and no build step for the code. The development tools are ESLint and web-ext, and they need Node.js 20.19 or later.

[docs/development.md](docs/development.md) describes the layout, the preview options, the build, and the code and data releases to the three stores.

## 📄 License

The code is under the [MIT License](LICENSE). The photos and the event images in the data repository have their own licenses, which the page shows with each photo.
