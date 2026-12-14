# QuietTube

QuietTube is a Manifest V3 Chrome extension that improves YouTube playback by muting advertisements and clicking an official Skip Ad control only after it becomes visible and enabled.

## Features

- Conservative detection using active player classes and explicit ad-state attributes
- Automatic ad mute with state-based audio restoration
- Official Skip Ad class selectors, checked for visibility and enabled state; repeated clicks on the same control are suppressed
- YouTube SPA navigation support
- Popup master control and separate YouTube-tab/player status reporting
- Persistent settings page
- No ad-network blocking, ad circumvention, tracking, or background telemetry

## Architecture

The content script uses a small state machine and separate modules:

- `ad-detector.js` observes the active player and nearby player host; generic visible overlays are not enough to classify an ad
- `ad-controller.js` coordinates state transitions and cleanup
- `audio-manager.js` captures mute state, leaves volume unchanged, and preserves in-ad user mute/volume adjustments
- `skip-handler.js` finds and clicks only visible, enabled skip controls
- `navigation-handler.js` resets stale state on YouTube navigation
- `dom-utils.js` centralizes player and button DOM helpers

The service worker updates the action badge. The popup and options page use `chrome.storage.local`.

## Project structure

See the `src/` layout for content, background, popup, options, utilities, and icons. Core logic tests are in `tests/`.

## Install unpacked

1. Clone or download this repository.
2. Open `chrome://extensions`.
3. Enable Developer Mode.
4. Select **Load unpacked**.
5. Select the QuietTube project folder.
6. Open YouTube and play a video.

## Use

- Open the QuietTube popup to enable or disable the extension.
- Use **Settings** for mute, skip, restore, logging, and notification preferences.
- The notification preference is currently stored but does not trigger browser notifications.
- Manual skipping remains available whenever YouTube does not expose a usable control.

## Permissions

- `storage`: persist validated user settings locally.
- YouTube host permissions: limit the content script and popup tab status access to YouTube domains, including YouTube Music. `activeTab` and the broad `tabs` permission are not requested.
- No broad host access, network blocking, tabs history, debugger, cookies, downloads, or scripting permission is requested.

## Testing

```text
npm test
npm run check
```

Tests use Node's built-in test runner and mocked DOM elements. `npm run check` runs `node --check` over all JavaScript files in `src/`, `tests/`, and `scripts/`. The automated suite does not load a live YouTube player.

### Manual YouTube QA

1. Load the extension unpacked.
2. Open YouTube and start a normal video.
3. Confirm the popup reports “normal video”.
4. If an ad is served, check mute and the official Skip Ad control.
5. Repeat with a non-skippable ad; confirm no unrelated controls are clicked.
6. Check original mute state, user mute/volume adjustments, and audio restoration.
7. Navigate to another video without reloading and observe player replacement.
8. Change options during playback and confirm the content script responds.
9. Disable QuietTube during an ad and confirm audio restoration.

## Known limitations

- YouTube DOM classes and controls can change.
- Automated tests establish behavior for mocked DOM signals, not current live YouTube markup. Detection is intentionally conservative and may miss ads with ambiguous or inaccessible DOM state.
- Non-skippable advertisements cannot be defeated or bypassed.
- SPA navigation and player replacement are covered by handler tests but have not been verified against a live YouTube session in this review.
- Audio tests cover muted state and volume changes in a mock video. Real player controls, browser media policies, and site-driven changes still need manual verification.
- Some localized or experimental YouTube layouts may not expose recognized controls.
- Live Chrome QA should cover pre-roll, mid-roll, consecutive ads, player replacement, and audio restoration.

## Troubleshooting

- If status says “Reload required”, reload the YouTube tab after installing or updating the extension.
- If a setting does not apply, open Developer Tools and enable debug logs in Settings.
- Remove and re-add the unpacked extension if Chrome cached an older manifest.
- On YouTube, use the browser reload button after changing content-script files during development.

## Privacy

QuietTube processes player state locally in the browser. It does not collect watch history or transmit video information. See [Privacy Policy](./PRIVACY.md).

## Development

No build step or third-party dependency is required. Edit source files, then reload the unpacked extension from `chrome://extensions`.

## Versioning

The initial release uses semantic-style version `1.0.0`. Update `manifest.json` and displayed popup versions together.

## Chrome Web Store readiness

Before publication, run manual QA on current Chrome stable and gather accurate screenshots. A human review should verify YouTube's current UI and the extension's compliance with Chrome Web Store and YouTube policies. Store approval is not guaranteed.

Policy-sensitive behavior to review:

- Skip interaction must remain limited to official visible controls.
- No ad-blocking or ad-serving-system claims should be used.
- Privacy disclosure must match the implementation.
