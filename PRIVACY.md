# QuietTube Privacy Policy

QuietTube operates locally inside your Chrome browser.

## Information stored

QuietTube stores only extension settings in `chrome.storage.local`, including:

- Master enabled state
- Auto-mute preference
- Auto-skip preference
- Audio restoration preference
- Debug logging preference
- Notification preference

The extension does not store YouTube watch history, video URLs, account identifiers, ad identifiers, or browsing history.

## Information processed

QuietTube reads visible YouTube player DOM state in local browser memory to detect advertisements and visible Skip Ad controls. This information is not transmitted by the extension.

## Network and tracking

QuietTube uses no third-party analytics, remote code, APIs, telemetry, cookies, or backend service. YouTube's normal network activity is unaffected except as controlled by YouTube itself.

## Permissions

Storage is used for settings. Active-tab access is used by the popup to identify the current YouTube tab and report real content-script state. Host access is limited to YouTube domains.

## Removal

Remove QuietTube from `chrome://extensions` to remove the extension and stop all processing. Chrome may retain locally stored extension data until the extension is removed or its storage is cleared.
