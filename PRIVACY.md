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

The notification preference is stored for the settings UI but does not currently cause notifications to be shown.

The extension does not store YouTube watch history, video URLs, account identifiers, ad identifiers, or browsing history.

## Information processed

QuietTube reads visible YouTube player DOM state in local browser memory to detect advertisements and visible Skip Ad controls. This information is not transmitted by the extension.

## Network and tracking

QuietTube uses no third-party analytics, remote code, APIs, telemetry, cookies, or backend service. YouTube's normal network activity is unaffected except as controlled by YouTube itself.

## Permissions

The `storage` permission stores settings. YouTube host access lets the extension inspect the active tab's YouTube URL and communicate with the declared content script. The extension does not request `activeTab`, the broad `tabs` permission, or access to other sites.

## Removal

Remove QuietTube from `chrome://extensions` to remove the extension and stop all processing. Chrome may retain locally stored extension data until the extension is removed or its storage is cleared.
