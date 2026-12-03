# Storyspace — adaptive discovery UI

The frontend is an original, provisional story-discovery concept. It is not affiliated with a streaming competitor.

## Run
Open `index.html` for offline/demo mode. For API-backed accounts, start the Java service in `../backend` on `http://localhost:8080`.

## Adaptive features
- Taste onboarding (genres, moods, languages, discovery balance)
- Feed re-ranking from preferences and recent interactions, with daily variation
- Story choices change the recommendations; a rotating featured story cycles through ranked candidates
- Personal saved list and browser-side preference/history persistence
- Optional backend sign-in: profile, preferences, catalog, recommendations, library sync
- Membership selector with provider-hosted PLUS checkout, account-scoped payment history, and period-end cancellation; no paid access is granted without a verified provider webhook. Admin creator console (role-gated), preview player
- Responsive, keyboard-friendly controls and reduced-motion support

## API mode
If the backend is running, the app can register/sign in, sync account preferences and library, fetch its catalog, and use the per-account recommendation endpoint. The backend uses a local H2 file by default. Configure the API's admin bootstrap credentials via environment variables.

## Limitations / legal preparation
- Demo data only; titles and metadata are fictional sample entries.
- Preview playback uses a CC0 sample clip, not a title's actual footage.
- No licensed catalog, full video delivery, DRM, production payment processing, or commercial readiness.
- Packaged native sign-in requires a configured absolute HTTPS API endpoint; no production API host is currently configured in this repository.
- Remote imagery requires an asset-license review and replacement/clearance for commercial use.
- Storyspace is a working name, not trademark-cleared. Brand and design clearance is not represented as completed.

## Configure the API endpoint
The client resolves its API root in this order: window.STORYSPACE_API_ROOT, the storyspace-api-root meta tag, then a host-aware default. Local development uses http://localhost:8080/api; the combined Render website uses same-origin /api; GitHub Pages requires the HTTPS STORYSPACE_API_ROOT Actions variable because a static Pages host cannot run the backend. Android/iOS/desktop builds use that same variable. API configuration is public and must never contain credentials or secrets.


## Upgrade batch: local profiles, advanced filters, player UX

- Local profiles (up to 8) keep independent watchlists, discovery preferences, recent activity and preview resume state on this device.
- My Universe: genre filter and sort by recently saved, title, rating or year.
- Search: filter by genre, format, maturity rating and year; reset filters and result counts are available.
- Preview player: ±10-second skips, playback speed, PiP (where supported), fullscreen and shortcut hints.
- Local profiles are not backend accounts and do not sync across devices. Preview media remains sample content only.


## Playback recovery

- The preview player shows a buffering/recovery overlay for delayed media data and provides a manual retry action when a source fails.
- A prolonged `stalled` event triggers one automatic source reload after 8.5 seconds, preserving the current playback position and attempting to resume playback.
- Automatic stall recovery is rate-limited to one attempt per 25 seconds to avoid repeated reload loops. If recovery fails, the manual retry remains available.


## Player seeking safeguards

- The timeline clamps seek input to a finite, valid seek window and ignores non-numeric slider values.
- Finite VOD media seeks from zero to its duration; live/DVR media uses the latest browser-reported seekable range and labels the timeline as LIVE.
- Seek previews use the same seek window as the player, so preview time and committed seek position stay aligned.
- Pointer cancellation clears the transient seek-preview state.


## Playback diagnostics

- The player status line reports the currently decoded video dimensions, media duration/live state, and buffered seconds ahead of the playhead.
- Network and ready-state labels help distinguish loading, metadata-only, frame-ready, and buffered playback states.
- When supported by the browser, dropped-frame counters expose rendering pressure; playback-rate changes are reflected immediately.
- Diagnostics use native media element APIs and gracefully omit unsupported frame-quality details.


## Shareable playback diagnostics

- The preview player includes a **Copy diagnostics** action below the live media status.
- The report captures source origin only (not the URL path, query or fragment), playback state, dimensions, playback position/duration, buffer ahead, ready/network state, playback rate, online status, dropped-frame support/count and browser user agent.
- Avoid sharing the browser user-agent string if you prefer not to disclose device/browser details.
- Copy uses the Clipboard API when available and a legacy selection fallback otherwise. It is user-triggered; the report is not uploaded automatically.


## Buffer health hints

- Player diagnostics classify buffering as offline, loading media, waiting for data, low buffer (<2 seconds), building buffer (2–8 seconds), or healthy buffer (8 seconds or more). Paused/ended playback is not misclassified as a low buffer.
- The hint is descriptive only; it does not change bitrate, seek position, or playback automatically.


## Keyboard seeking for live/DVR

- Keyboard seek shortcuts (Left/Right, J/L) use the latest seekable DVR window when the source is live and does not expose a finite duration.
- Seeking is clamped to the available DVR window or VOD duration; unavailable seek windows are ignored safely.


## Live-edge shortcut

- Press `G` in the player to jump to the current live edge of a seekable DVR stream. It is a safe no-op for VOD or when a valid live seek range is unavailable.


## Percentage seeking

- Press `0`–`9` to seek to 0%, 10%, …, 90% of the current VOD duration or live DVR seek window.
- Percentage seeking is clamped to the current valid window, provides accessible feedback, and safely ignores unavailable seek ranges.


## Home/End seeking

- `Home` jumps to the beginning of VOD or the earliest available DVR seek point.
- `End` jumps to the VOD end or current live edge for DVR. Both safely no-op when a seek range is unavailable.


## Volume controls

- Up/down arrows adjust volume in 5% increments and show accessible volume feedback.
- Shift + up/down adjusts volume in 10% increments. Volume remains clamped from 0 to 100%.


## Playback speed shortcuts

- Press `<` to decrease playback speed by 0.25×, down to 0.25×.
- Press `>` to increase playback speed by 0.25×, up to 2×.
- The player announces the active speed accessibly.


## Touch seeking on live streams

Touch horizontal swipes and double-tap skip now use the active seekable range, so DVR streams stay inside their available rewind window instead of incorrectly clamping against an infinite live duration.


## Caption language preferences

- Caption language preferences normalize underscore and hyphen locale tags and match regional variants (for example, `en` and `en-US`) when tracks are refreshed.
- Explicitly choosing captions Off remains respected; unavailable saved languages safely fall back to Off rather than selecting an unrelated track.

## Offline video library management

- The preview player lists saved offline copies, their known sizes, and the combined known storage usage without displaying media URLs.
- Each saved copy can be removed individually, or all local copies can be cleared together; neither action deletes the server's original media.
- Cache writes, individual removals, quota eviction, and clear-all use one exclusive browser lock so concurrent tabs cannot recreate or evict entries mid-operation.
- Safe cache management requires a browser with the Web Locks API; saved videos remain readable when write coordination is unavailable.
- Offline copies remain limited to 250 MB per video and are evicted by least-recent use when device storage needs recovery. A new video that cannot fit by itself is rejected before any existing saved copy is removed.
- Service-worker activation preserves the dedicated offline-media cache, so installing a new PWA shell does not delete saved offline videos.


## Display and accessibility upgrades

- A device-local Display & accessibility panel lets viewers switch on compact browsing cards, higher-contrast text and controls, and reduced motion. Reduced motion follows the operating-system preference until the viewer chooses an override.
- A page-reading progress indicator and a floating Back to top control improve orientation on long discovery pages.
- The settings panel is available from the profile menu and with `Alt+Shift+D`. The controls are keyboard accessible and work without an account or backend connection.


## Shareable story links

- Story details include a Share story action. It uses the device share sheet when supported and otherwise copies a link to the clipboard.
- Shared links open the matching catalog title directly in its details view. API-backed IDs and built-in demo IDs use distinct link tokens to avoid collisions.
- Deep links respect Kids Mode visibility; a title hidden by the active age guide will not be opened.
- The share control works without an account and preserves unrelated URL query settings, including TV mode.


## Story comparison

- Add up to three movies or series to a temporary comparison tray from the story details view.
- Compare format, release year, genres, audience rating, score, runtime, language, watch progress and Storyspace original status side by side.
- Built-in catalog IDs and backend catalog IDs use separate keys so they cannot collide.
- Comparison is device-session only; it does not modify account data or send anything to the backend.
- The comparison view rechecks the active profile's Kids Mode rules before showing selected titles.


## Personal ratings and private review notes

- The title details panel supports a personal 1–5 star rating and an optional private review note (maximum 800 characters).
- Personal ratings are stored separately for each local profile. For signed-in users, ratings sync through the existing `PATCH /api/library/{titleId}/rating` endpoint when the title is in My Universe.
- A rating entered before saving a backend catalog title is kept locally and queued for account sync once that title is added to My Universe and the account reconnects.
- Private review notes never leave the browser and are included in the user's versioned data export. They are not public reviews.


## Social discovery and public review moderation

- The Community & social panel lets signed-in members enable or disable their public profile, add a short bio, discover public profiles, follow/unfollow people, and opt individual My Universe titles into public display.
- Public profile and title visibility are both required before saved titles appear to other users.
- Catalog details show approved community reviews. Signed-in members can submit one review per saved catalog title; new and edited submissions enter the admin moderation queue.
- Helpful votes can be toggled on approved reviews. Public reviews and social features require the Storyspace API; local-only demo titles cannot be submitted as server reviews.
- The Creator Console displays pending-review moderation controls and new community metrics.
- Members can privately report an approved review with a short reason. Duplicate reports and reports on one's own review are blocked by the API.
- The Creator Console has a separate report queue: dismiss keeps the review published, while action removes it from the public feed.
- The activity bell includes a private account notification inbox for new followers and review/report moderation outcomes.
- Members can submit up to five review reports in a rolling 24-hour period. The Creator Console includes a read-only moderation history showing moderator, action, target, status change and timestamp. Members can mark notifications individually or mark all read; unread items are counted on the bell.
- Recommendation ranking now incorporates local personal ratings, while the backend feed also uses saved-title rating signals.

### Account data export

Use **Export my data** in the account menu. While signed in, Storyspace combines the current device's local preferences, saved titles, history, resume points and private feedback notes with cloud account data from `GET /api/profile/export`. When signed out, the downloaded file is clearly marked as device-only. Failed account exports do not silently fall back to a partial download. Version-1 device backups remain importable; version-2 combined exports restore only device-local fields and never overwrite cloud account records.

### Account deletion

Signed-in members can choose **Delete cloud account** in the account menu. The flow requires the current password and typing `DELETE` before the API removes cloud account data. Moderation audit history is retained with the former moderator anonymized. Device-only profiles, local playback history and private notes remain on the device and are not deleted by this cloud-account action.


### Recent search history

The header search field keeps the eight most recent non-empty searches on the current device. History is scoped to the active local profile, de-duplicates case-insensitively, and is never sent to the API. Focus the search field to reopen a query, remove one entry, or clear the full history. Searches can also be saved after a short typing pause or with Enter. Browsers with storage disabled continue to support search without saving history.


### Tabbed story details

The story details dialog now separates **Overview**, **Reviews** and **Similar stories** into accessible tabs. Existing private ratings, public community reviews, sharing, comparison, Smart Queue and collection actions remain available. Left/right arrows move between tabs, Home/End jump to the first/last tab, and opening another story resets the dialog to Overview. The tab scripts and styles are included in the offline app shell.


### Movie-card touch and keyboard polish

Quick actions are now visible on touch-first devices, with larger tap targets and no hover requirement. Desktop cards retain their hover/focus reveal. Cards expose group semantics instead of nesting interactive buttons inside a button role, while Enter/Space still opens details. Focus rings and reduced-motion handling are included. Service-worker shell cache v155 refreshes the updated frontend.


### Story-details keyboard focus

The story-details dialog now returns keyboard focus to the exact card or action that opened it. Opening a second story from inside the dialog keeps the original external trigger; if that element was removed or hidden while the dialog was open, focus safely returns to the main content. Tab and Shift+Tab also recover focus into the dialog when it starts outside, and the close control has a visible focus ring and a 44px touch target. The dialog exposes its story description to assistive technology. Service-worker shell cache v156 includes the focus controller for offline use.


### Mobile bottom navigation

Small screens now have a persistent five-action navigation bar for Discover, Search, My Universe, Continue and Profile. It reuses existing navigation/search/profile actions, exposes current-page state to assistive technology, respects safe-area insets, and hides while the search keyboard is open. TV mode keeps spatial navigation instead of showing the mobile bar.

### Search refinement controls

Active genre, format, age, language, year and sort selections appear as removable chips. Query-style filters such as `genre:Adventure` can also be removed individually without clearing the remaining query. The empty state offers genre shortcuts and a one-tap filter reset.

### Quick playback speed

The preview player adds one-tap 0.75×, 1×, 1.25×, 1.5× and 2× playback presets. The active preset stays synchronized with the existing speed selector and native video playback rate. Existing selector and keyboard controls remain available. Service-worker shell cache v157 includes the new interface scripts and styles.


### Card artwork and results layout

Poster cards now show a lightweight shimmer while artwork loads and a branded initials fallback when a URL is missing or fails. The My Universe quick action exposes its selected state with `aria-pressed`. Search results include a Compact/Comfortable layout toggle, persisted on the device and synchronized between tabs. Service-worker shell cache v158 includes the layout controller and styles.


### Smart search suggestions

The search field now offers matching catalog titles as you type, with ArrowUp/ArrowDown navigation, Enter to choose, and Escape to dismiss. Suggestions use the local catalog, expose an accessible listbox/active-descendant relationship, and do not issue network requests.

### Recommendation transparency

Story details include a **Why this story?** panel. It explains relevant local signals such as preferred genres or moods, saved-story overlap, viewing interests, time-of-day discovery mood, continue-watching progress, and community rating. Reasons are derived from the active local profile and are rendered as explanation chips.

### Profile-aware playback speed

Quick playback speed is remembered separately for each local profile. The last supported preset is restored when the next video loads, stays synchronized with the selector and video rate, and can still be changed with either control. PWA shell cache v159 includes the search and recommendation modules/styles.


### My Universe watch-status filters

My Universe now supports All progress, Continue watching, Not started and Finished filters alongside the existing genre, search and sort controls. Progress is clamped safely and a title is treated as finished at 95% or more. The filter remains selected while the catalog refreshes.

### Collection insights

Each collection detail view now summarizes saved stories, distinct genres, titles in progress, completed titles and estimated total runtime when runtime metadata is available. The insight strip updates with the collection and clears when the detail view closes. PWA shell cache v160 includes both upgrades and their responsive styles.


### My Universe pulse and quick filters

The My Universe header now includes live counts for all saved stories, not started, in progress and finished. Each count is a one-tap filter and stays synchronized with the existing watch-status dropdown. An accessible progress bar shows average watch progress across the saved library and the number of titles with viewing activity. The compact pulse layout adapts to phones and respects reduced-motion preferences. PWA shell cache v161 includes the new controller and stylesheet.

 
### Time-budget discovery planner

- The Discovery Studio includes a watch-time planner with 90, 105, 120, 135, 150 and 180 minute budgets, plus an any-time option.
- It ranks feature films that have a known runtime and fit within the selected window; series season labels and unknown runtimes are excluded rather than guessed.
- Demo/sample streams stay opt-in and are visibly labelled so they are not confused with feature films.
- Picks re-check the active profile’s Kids Mode visibility before rendering and open the existing story-details view. The planner uses the local catalog and remains available offline. PWA shell cache v162 includes the controller and responsive styles.


### My Universe saved timeline

My Universe can now be narrowed by save date: all time, the last 7 days, the last 30 days, older saves, or entries without a reliable save timestamp. Counts stay visible for each window, the chosen window is remembered on the device, and an **Oldest saved** sort complements the existing newest-first order. Timestamp parsing tolerates legacy second-based and ISO timestamps while treating invalid or implausibly future values as undated. PWA shell cache v164 includes the timeline controller and responsive styles.


### Pinned collections

Collections can be pinned and filtered into a dedicated pinned-only view. Pinned shelves appear first while preserving their manual order, and arrow/drag reordering remains scoped to the same pin group. Pin state is saved in the active local profile and preserved by collection backup exports/imports; older backups default safely to unpinned. The pin filter exposes live pinned/total counts, an empty state, keyboard focus restoration and reduced-motion-aware styling. PWA shell cache v165 includes the helper and stylesheet.


### Collection Cover Studio

Each personal shelf can choose its own **Mosaic** (up to four posters), **Spotlight** (one featured poster), **Triptych** (three side-by-side posters), or **Minimal** (icon-only) cover. The layout can be selected while creating a collection or changed later from its detail view. Cover preferences are stored per local profile, preserved in collection backup exports/imports, and older backups safely default to Mosaic. PWA shell cache v167 includes the helper and cover layouts.


### Dynamic collection artwork and cover editor

Collection covers support **Smart mix**, **Highest rated**, **Continue watching**, and **My poster order** modes. Smart mix adapts to title scores, in-progress activity and genre variety; other modes use catalog signals or a custom poster sequence. The collection detail page includes a drag-and-drop editor with keyboard/touch-friendly move buttons and a one-tap reset to Smart mix. Poster order and mode are saved per profile and included in collection backups.

### Profile-aware discovery balance

The home discovery surface exposes Comfort, Balanced and Explore modes. They feed the existing recommendation ranking signals and are saved through the active local profile. The panel summarizes genres inferred from saved stories and recent activity.

### Mobile interaction polish

Collection poster editing becomes a swipeable, snap-aligned rail on phones. Shelf reorder/pin controls, mood chips and collection actions use larger touch targets, while focus styles and reduced-motion behavior remain available. PWA shell cache v168 includes the new controllers and styles.


### Profile-aware Viewing Insights

The home dashboard summarizes the active local profile's explored titles, recorded actions, saved stories, in-progress/finished saved titles, top genre signals, and recent activity. A seven-day chart counts each title on its latest recorded activity day; it does not claim to measure watch time or a daily session streak. Insights stay on the device and refresh when profile data, watch progress, or the saved library changes. PWA shell cache v169 includes the module and styles.


### Advanced Viewing Insights and personal analytics export

The active local profile keeps a bounded activity ledger (up to 1,000 events) for story details, saves/removals, preview starts and preview completions. Existing profiles migrate from their latest-per-title history without inventing old events. Viewing Insights now compares 7-day and 30-day periods, shows daily interaction bars, active days, top titles, genre distribution and genre momentum against the previous matching period. The selected bar exposes its exact date, event count and distinct title count. Swipe left/right on the chart to switch the period on touch devices; keyboard arrows work in the range selector.

The dashboard exports local analytics as CSV or JSON without contacting the API. Full device exports and profile backups include the activity ledger; clearing a profile's watch history also clears its ledger. CSV fields are quoted and spreadsheet-formula prefixes are neutralized. PWA shell cache v170 contains the updated insights module and styles.


### Discovery Studio Plus and expanded My Universe actions

Discovery Studio now offers **Because you like**, **New territory**, **Continue**, and **Wildcard** lanes. It derives genre signals from the active profile's activity events and saved titles, excludes demo/sample streams, respects Kids Mode visibility, and keeps dismissed suggestions separate per local profile. Picks and genre lanes are based only on the current catalog.

My Universe bulk selection now includes **Select unfinished**, **Select not started**, **Add to Watch Later**, and a versioned selected-title JSON export. Exports contain selected title metadata and save dates only; authentication tokens are never included. On mobile, bulk controls remain thumb-accessible in a sticky, safe-area-aware toolbar. PWA shell cache v171 includes the new controllers and styles.


### Weekly Watch Goals and expanded display preferences

- **Weekly story goals** let each local profile choose a target of 3, 5, 8 or 12 distinct catalog stories over the last seven local calendar days.
- **Active-day goals** can be set from 2 to 7 days. A streak counts consecutive local calendar days with recorded discovery activity; the current day may remain in progress until midnight.
- Five milestones recognize first discovery, five unique stories, genre variety, a three-day streak and completed previews. Progress is calculated from the profile's retained activity ledger and catalog metadata.
- These metrics describe recorded discovery interactions, not measured watch time. No activity is uploaded for the goals panel.
- Display & accessibility now adds 90–120% interface text scaling and Aurora, Ocean or Ember accent palettes alongside compact browsing, higher contrast and reduced motion. Preferences remain on this browser/device. PWA shell cache v172 includes the goal controller and styles.


### Smart tags and Watch Party Planner

- **Personal smart tags** add up to 20 labels per story, using quick presets (Must watch, Comfort, Date night, Family time, Mind-bending, Weekend, Rewatch and Thought-provoking) or custom tags. Assignments are namespaced by title identity and active local profile.
- **My Universe tag filters** work alongside genre, progress, save-date and text-search filters. Assignments can be exported/imported through a versioned JSON backup; imports merge without replacing existing labels.
- **Watch Party Planner** stores up to 30 plans per local profile, accepts up to 10 guest display names, shares a selected-story deep link, and downloads a UTC .ics calendar event.
- Guest names and notes are included only when the viewer explicitly shares/downloads the invitation. Do not enter email addresses or sensitive details. Plans stay device-local until the invitation is manually shared.
- The planner does not provide real-time rooms, chat, or synchronized playback. It is an invitation/calendar helper, not a live watch-party service. PWA shell cache v173 includes the companion controller and styles.


### Library Intelligence

- **Library Intelligence** summarizes saved, in-progress, unstarted and finished titles, genre diversity and explicitly entered personal ratings. It adds three local focus lanes (continue, fresh starts and rewatch) and a CSV library brief with personal tags and save dates.
- Insights are calculated from the active local profile's saved catalog. Personal ratings and tags are not sent to the backend by this dashboard.
- PWA shell cache v174 includes the Library Intelligence controller and responsive styles.


### Social directory and Creator Console upgrades

- **Social directory** can bookmark public creator profiles on this device, filter the current directory by All, Following or Saved, and sort by follower count, following count or name. Bookmarks are namespaced by the signed-in account identifier; bookmarking does not change profile visibility or follow relationships.
- **Creator Console** adds searchable review/report queues, newest/oldest/rating sorting for reviews, newest/oldest sorting for reports, and a formula-safe moderation audit CSV export. Existing administrator role checks remain unchanged.
- PWA shell cache v175 includes the social directory and Creator Console helper modules.


### My Universe Smart Views

- Save up to 20 named filter views per local profile, capturing sort order, genre, watch status, text search, saved-date window and personal smart-tag filter.
- Apply a saved view from the selector or its quick-access chip; changing the current filters does not silently overwrite a saved view. Saving the same name intentionally updates that view.
- Export and import use a versioned JSON backup containing filter settings only. Imports merge without replacing same-name local views; malformed, oversized and over-limit backups are rejected safely.
- Saved views stay in browser storage, are isolated by local profile, and refresh across open tabs. They do not upload search terms or tags to the backend. PWA shell cache v176 includes the module and responsive styles.


### Personal Story Journal, Creator Studio drafts and offline sync status

- **Personal Story Journal** lets a viewer add dated reflections and a mood to a catalog story, keep an automatically saved local draft while writing, revisit/delete individual entries, rotate reflection prompts, and import/export a versioned journal backup. It is namespaced by the active local profile and is never sent to the API. Up to 300 entries are retained per profile.
- **Creator Studio · Draft library** extends the existing administrator-only publisher workflow with local metadata drafts, film/series/short/documentary templates, ready-to-review markers, duplicate/load/delete actions and a versioned JSON backup. Loading a draft populates the existing publisher form; it never publishes automatically. Up to 40 drafts are retained per local profile.
- **Connection & sync status** shows when the app is offline and counts queued account-library changes without exposing title names. Once the browser reconnects it attempts to reconcile queued changes; a manual Retry sync action is also available to signed-in viewers. Authenticated API responses remain excluded from service-worker caches.
- PWA shell cache v177 includes the journal, Creator Studio draft manager and network status modules/styles.


### Journal Hub and Creator Studio Quality Gate

- **Journal Hub** gathers up to 300 private reflections into one searchable notebook. Search matches title, note, prompt and mood; filter by feeling; sort by date; inspect story/active-day/streak summaries; return to the originating catalog title; delete an entry; and export the full profile backup. Entries remain device-local. The active view shows at most 10 entries at a time with a load-more action.
- **Creator Studio Quality Gate** adds live validation and a metadata/artwork preview. Required checks cover lowercase kebab-case slug, title, synopsis length, language, year, rating, format and score. Missing artwork or mood signals are warnings; invalid HTTP(S) artwork URLs are errors and never appear in the preview. A draft cannot be marked ready until required checks pass. Creator draft storage is isolated by both signed-in account and local profile.
- PWA shell cache v178 adds the Journal Hub module and styles; Creator Studio validation extends the existing cached module.
