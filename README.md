# QuietTube

QuietTube is a Manifest V3 Chrome extension that improves YouTube playback by muting advertisements and clicking an official Skip Ad control only after it becomes visible and enabled.

## Features

- Multiple, conservative YouTube ad-state signals
- Automatic ad mute with state-based audio restoration
- Official, visible, enabled Skip Ad button interaction
- YouTube SPA navigation support
- Popup master control and real player/status reporting
- Persistent settings page
- No ad-network blocking, ad circumvention, tracking, or background telemetry

## Architecture

The content script uses a small state machine and separate modules:

- `ad-detector.js` observes the player and detects strong ad-state signals
- `ad-controller.js` coordinates state transitions and cleanup
- `audio-manager.js` captures/restores player mute and volume state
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
- Manual skipping remains available whenever YouTube does not expose a usable control.

## Permissions

- `storage`: persist validated user settings locally.
- `activeTab`: allow the popup to inspect the active YouTube tab and communicate with its content script.
- YouTube host permissions: run DOM interaction only on YouTube watch/player pages, including YouTube Music.
- No broad host access, network blocking, tabs history, debugger, cookies, downloads, or scripting permission is requested.

## Testing

```text
npm test
npm run check
```

Tests use Node's built-in test runner and do not require live YouTube pages. Add browser manual QA for real YouTube DOM variations.

### Manual YouTube QA

1. Load the extension unpacked.
2. Open YouTube and start a normal video.
3. Confirm the popup reports “normal video”.
4. Play a skippable ad; confirm mute and skip behavior.
5. Repeat with a non-skippable ad; confirm the extension does not click unrelated controls.
6. Verify original mute and volume return after the ad.
7. Navigate to another video without reloading.
8. Disable QuietTube while an ad is playing and confirm audio is restored safely.

## Known limitations

- YouTube DOM classes and controls can change.
- Detection is intentionally conservative and may miss ads with ambiguous or inaccessible DOM state.
- Non-skippable advertisements cannot be defeated or bypassed.
- The extension does not guarantee restoration if YouTube replaces the player or a user changes the audio element directly.
- Some localized or experimental YouTube layouts may not expose recognized controls.

## Troubleshooting

- If status says “Not detected”, confirm the active tab is YouTube and reload the page after installing or updating the extension.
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
