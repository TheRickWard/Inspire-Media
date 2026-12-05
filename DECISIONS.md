# Decisions

Each entry records what was decided, why, and the date.

## 2026-11-25 – Browser-based, not separate native apps
**Decision:** Build everything as web apps that run in a browser. The venue tools will run on Windows laptops and iPads from the same code.
**Why:** One codebase instead of separate Windows and iOS programs. Rick's brief asked for browser-based.

## 2026-11-25 – Build the online portal first
**Decision:** Build the online portal (accounts, events, entries, payments, music upload, critique delivery) before the offline venue tools.
**Why:** Rick's choice. The venue tools will load an "event pack" (program data plus music in running order) that the portal produces.

## 2026-11-25 – Many organisers from day one
**Decision:** The portal supports multiple organisers. Rick's business runs its own events, and other organisers can pay to use the portal with their own login and see only their own competitions. Rick has an overall admin view.
**Why:** Rick plans to offer the portal to other organisers for a fee. Building this in later would mean reworking the database.
**Later:** How other organisers pay Rick (monthly, per event, or a cut of entries) is not decided yet.

## 2026-11-25 – Hosting
**Decision:** Use free starter tiers while building. Rick will pay for hosting once the portal is operational.

## 2026-11-25 – Payments via Square
**Decision:** Take entry payments through Square. Rick has an ABN. Build and test in Square's test mode first; no real money moves until Rick says so.

## 2026-11-25 – Code location
**Decision:** Code lives in the GitHub repository TheRickWard/Inspire-Media.

## 2026-11-25 – Building blocks (approved by Rick)
**Decision:** Next.js + TypeScript + Tailwind for the website; Supabase for the database, logins and file storage; Vercel for hosting; Square's toolkit for payments (stage 2); PapaParse for CSV files; Zod for checking forms.
**Why:** Rick's brief suggested Next.js. Supabase gives a database, logins and file storage in one free-to-start service, can store data in Sydney, and enforces "organisers only see their own data" inside the database itself.

## 2026-11-25 – Theme from the Inspire logo
**Decision:** The portal uses the Inspire Dance & Fitness logo and its colours: white header with the logo, a rainbow stripe, purple buttons with magenta highlights.
**Why:** Rick asked for the logo to be used for all theming.

## 2026-11-25 – How organisers get access
**Decision:** Anyone can create an account. An Inspire admin then creates an organiser and makes an existing account its owner. Owners can add staff (who must have an account).
**Why:** Simple and safe for stage 1. Self-service organiser sign-up with fees can come later.

## 2026-11-25 – Public program shows names
**Decision:** Once an event is published, the public page shows the program overview (sessions, sections and item counts). Performer names are readable by the public database rules for published events, as in a printed program, but the page doesn't list them yet. No contact details or ages of children are stored in the program.
**Why:** Programs are normally public, but many competitors are children. Revisit before showing names publicly.

## 2026-11-25 – Item numbers are text, running order is separate
**Decision:** Item numbers can contain letters (e.g. "45A" for late entries). The running order is stored separately, so items can be moved without renumbering.

## 2026-11-25 – Scratch rather than delete
**Decision:** Withdrawn items are "scratched" and stay in the records. Delete is only for mistakes and asks for confirmation.

## 2026-11-26 – Who enters, and what we keep about dancers
**Decision:** Any account can add dancers and enter them, so parents can enter their own children and studios can enter their whole team. For each dancer we keep only the name, date of birth (to check age groups) and studio. The account holder is the contact.
**Why:** Matches how eisteddfods usually run, and keeps as little information about children as possible. Confirmed by Rick on 2026-11-26.

## 2026-11-26 – Entries are created when paid
**Decision:** Entries sit in a cart until paid. Only paid cart items become program entries, without an item number until the organiser numbers the program. Nobody can mark a cart paid or change a fee directly; only the database's own checks can.
**Why:** Keeps the program free of unpaid entries and stops fee tampering.

## 2026-11-26 – Newer Supabase projects need explicit access grants
**Decision:** Every database change file grants the website access to new tables and functions explicitly.
**Why:** The live Supabase project doesn't grant access by default (found while going live).

## 2026-11-26 – Studio entries need only the studio name
**Decision:** There are two ways to enter. Parents (or studios who want ages checked) pick their saved dancers. A dance studio can instead make a "studio entry" with just the studio name. No dancer names or birth dates are stored for studio entries, so the portal doesn't check ages or dancer numbers for them. Competitors don't give a routine title when entering.
**Why:** Rick asked for this on 2026-11-26. It stores the least information about children. Organisers can still check ages at the venue. Confirmed by Rick on 2026-11-26.

## 2026-11-26 – Organisers can open or close entries by hand
**Decision:** Entries open and close automatically on the event's dates. An organiser (or the Inspire admin) can override this on the event page: "open now", "closed now", or back to automatic.
**Why:** Rick asked for a way to reopen or close entries when needed.

## 2026-11-26 – Square and PayPal
**Decision:** Checkout offers two ways to pay: Square (cards, Apple Pay, Google Pay) and PayPal. Both are set up in test mode first. Keys go in Vercel's environment variables, never in chat or the code. Each paid cart records which provider was used and its payment reference, so payments can be matched up in either account.
**Why:** Rick asked for PayPal as well as Square on 2026-11-26.

## 2026-11-26 – How online payments work
**Decision:** Competitors pay on Square's or PayPal's own secure page (we never see card details). When they come back, the website asks Square or PayPal directly whether the money arrived and how much, and only then marks the cart paid. Paying puts each item into the organiser's program (no item number yet) and gives a receipt number like INS-1001. Changing the cart after starting a payment cancels that payment attempt, so the amount paid always matches the cart. Only the website's server key can mark a cart paid. No new libraries: the website talks to Square and PayPal directly.
**Why:** Safest and simplest option. No card data on our site, and nothing a competitor does in their browser can mark a cart paid.
**Note:** For now all payments go into Inspire's own Square and PayPal accounts, including for other organisers' events. Paying other organisers out (or connecting their own accounts) is a later decision.

## 2026-11-26 – Numbering entries
**Decision:** The Program page has two buttons. "Number new entries only" keeps every existing number and gives each new entry the number of the item before it plus a letter (12A, 12B…), so numbers already sent out don't change. "Renumber the whole program" numbers everything 1, 2, 3… in running order (it asks first, because existing numbers change). Scratched items keep their place and get a number.
**Why:** Rick asked for numbering in one click. Late online entries are common after a program is shared, so the safe option is offered first.

## 2026-11-26 – Backup for payments (webhooks)
**Decision:** Square and PayPal also notify the website directly when someone pays. The website checks the notification is genuinely from Square/PayPal (signature check), then asks them what was paid, the same as when the competitor comes back. Organisers can also press "Check with Square/PayPal" on an unpaid cart.
**Why:** Rick asked for a backup so payments aren't missed if someone closes the page before returning.

## 2026-11-27 – Music upload
**Decision:** One music file per entry: MP3, M4A or WAV, up to 20 MB. Files are private (only the person who entered and the event's organisers can play them). Competitors can upload or replace music until the event's "Music upload due" date (or the last day of the event if none is set); organisers can always upload or replace. The file goes straight from the browser to storage using a one-off link the website hands out after checking who you are. The organiser's "Download all music" builds one zip in the browser, named in running order ("003 - Item 12A - Jane Jones.mp3"), for the whole event or one session. No new libraries (the zip is made by a small piece of our own code).
**Why:** Rick chose music as stage 3. Uploading straight to storage avoids Vercel's small upload limit, and zipping in the browser avoids Vercel's download size limit.
**Note:** Supabase's free plan stores about 1 GB in total. Rick will buy more storage before a real event.

## 2026-11-27 – Password reset, and Privacy and terms
**Decision:** "Forgot your password?" on the sign-in page emails a reset link (it gives the same answer whether or not the email has an account, so it doesn't reveal who's signed up). The link must be opened in the same browser it was requested from. A draft Privacy and terms page is linked in the footer and on sign-up; it is written for Australian privacy law but is a draft until Rick has it checked.
**Why:** Rick asked for these in the gap check (27 Nov). The site holds children's names and dates of birth and takes payments.

## 2026-11-27 – One cart for several competitions
**Decision:** Competitors have one Cart page (link at the top of every page) holding entries for all their competitions, paid in a single Square or PayPal payment. Behind the scenes each competition keeps its own cart, so each organiser only sees their own entries and each competition gets its own receipt number (the receipt shows which other receipts the same payment covered). Changing any part of the cart cancels a payment that was started, so the amount always matches. If one competition has closed, its items must be removed before paying.
**Why:** Rick's requirements ask for a shopping cart for multiple events (confirmed 27 Nov).
**Note:** All payments still go to Inspire's Square/PayPal accounts (see "How online payments work").

## 2026-11-28 – Voice critiques (portal)
**Decision:** Organisers upload adjudicators' recorded critiques on a new Critiques tab (MP3, M4A, WAV or WebM, up to 20 MB, private storage). Many files can be uploaded at once: each is matched to an entry by the item number in its file name ("12A.mp3", "012 - Jane.m4a", "Item 12A.wav"), and the matches are shown before anything uploads. An entry can have several critiques (one per adjudicator); a single one can be added or removed on any entry. Competitors only see, play and download their own critiques after the organiser presses Release (for the whole competition, or one session at a time); releasing can be undone with "Hide".
**Why:** Rick asked (28 Nov) for the critiques portal with a release button, amendments later if needed.

## 2026-11-28 – Reports and printable program
**Decision:** Each competition has a Reports tab with a summary (entries, studios, money received online, music and critiques still missing; tables by section and by studio) and three spreadsheet downloads (CSV): entries (with who entered, receipt, fee, music and critique), studio totals, and payments. Dates of birth are never included. The printable program lists the running order by session then section (item, performer, studio), leaves out scratched entries, and is printed or saved as PDF with the browser's own print window (no new library). Anyone can see it once the competition is published; organisers can print a draft.
**Why:** Rick chose reports and a printable program next (28 Nov) to finish the portal before the venue tools.

## 2026-11-28 – Refunds
**Decision:** Refunds are given from the receipt page, by the organisation's owners and the site admin only (not staff), because they move money. Tick the entries being refunded (the amount fills in from their fees and can be lowered, e.g. to keep an admin fee), or tick none for a part refund. The money goes back through the same Square or PayPal payment, or the refund is just recorded if it was paid back another way (cash, bank transfer). Ticked entries can be scratched from the program at the same time. The database never allows more than was paid to be refunded, or the same entry twice. If Square/PayPal can't be reached, the refund waits and can be tried again without any risk of refunding twice. Square/PayPal tell the payer; the portal doesn't send its own email. Receipts show refunds and the total after refunds; the Payments tab and Reports show money received after refunds.
**Why:** Rick asked for refunds in the portal (28 Nov).

## 2026-11-28 – Sound Desk music player: an installable offline web app
**Decision:** The sound-desk player is a web app at /player on the portal's address, installed as an app (Edge/Chrome "Install app" on Windows, "Add to Home Screen" on iPad) rather than separate native Windows and iPad apps. Music is loaded from the portal's "Download all music" zip (or music files from a folder or USB stick) and kept on the device, so it plays with no internet. While a song is playing or paused, every other Play button is locked until Stop or the song ends. Late music is placed by the item number at the start of its file name ("12B ...") and can be moved with up/down buttons. Volume is set in the app (through the browser's audio engine, because iPads ignore a web player's own volume). The player is plain files in public/player (no new libraries, no build step), and it doesn't need anyone to sign in.
**Why:** Rick chose this (28 Nov): one app covers Windows and iPad, no App Store, Apple developer fee or Mac needed, updates arrive automatically, and the critique recorder can be built the same way.
**Limits:** On iPad the sound output is chosen in Control Centre, not in the app. iPad can clear stored website data if it runs very low on space, so load the music on the morning of the event. On iPad, load the music inside the installed app (it keeps its own storage, separate from Safari). Zips over 4 GB can't be read; download one session at a time instead.

## 2026-11-28 – Music download file names
**Decision:** Files in "Download all music" are named competitor, section, then music title if there is one, with the running-order number first: "003 - Jane Jones - Junior Jazz Solo - Shake It Off.mp3". The item number is no longer in the name. The music title is the entry's "routine title" (filled in from an imported program CSV; online entries don't ask for one). A " - " inside a name becomes "–" so the parts stay clear. The Sound Desk player reads both the new names and the older "003 - Item 12A - ..." names.
**Why:** Rick asked for competitor, section, music title (28 Nov). The running-order number stays at the front so the files sort like the program in a folder and in the player.
**Note:** Without item numbers in the zip, late music added in the player goes to the end of the list and is moved into place with ▲ ▼.

## 2026-11-28 – Sound Desk: play straight from USB or a folder
**Decision:** The player has a "USB / folder" panel on the left. "Choose folder" (Windows) or "Choose files" (iPad and Windows) lists the music there, in name order, with a Play button on each. These songs play straight from the USB stick or folder: they aren't copied to the device, aren't added to the running-order list, don't get marked played and don't change "Up next". The same one-song-at-a-time lock covers the panel and the list. The panel empties when the player is closed (browsers only allow access to the files you chose this time).
A USB song shows in its own small player (progress, Pause, Stop, Back to start) inside the panel; the big controls stay for the list, which keeps priority on the page.
**Why:** Rick asked (28 Nov) to play music from a USB drive or onboard folder without importing it into the list.

## 2026-11-28 – Sound Desk: fade out, search, song lengths, played in blue
**Decision:** "Fade out" lowers the music to silence over 3 seconds, then stops (Stop or Pause during a fade cancel it and bring the volume back). A search box filters the list by competitor, section, music title or item number. Each song's length is read on the device in the background and shown in the list (and the USB panel). There is one "Time limit" setting in the player (e.g. 3:00, blank = off); songs longer than it show ⚠ in red. Played songs are highlighted in Inspire blue (#0096d6).
**Why:** Rick picked suggestions 1–3 (28 Nov) and asked for played songs in blue from his colour theme. The portal doesn't store per-section time limits yet, so the player has one limit for now.

## 2026-11-28 – Sound Desk: scratching at the venue
**Decision:** Each song in the player has a Scratch button. A scratched song is greyed out and crossed through, keeps its place in the running order, can't be played (its Play button is locked) and is skipped by "Play next". Unscratch puts it back. Scratches are kept on the device. Entries already scratched in the portal before the music is downloaded aren't in the zip at all.
**Why:** Rick asked to grey out scratched items (28 Nov). Scratches mostly happen on the day, when the player is offline, so they are made in the player rather than read from the portal.

## 2026-11-28 – Sound Desk: no time limit on tracks
**Decision:** The player's "Time limit" setting and ⚠ warnings are removed. Song lengths are still shown.
**Why:** Rick asked not to have a time limit on tracks (28 Nov). This replaces the time-limit part of "fade out, search, song lengths, played in blue".

## 2026-11-28 – Sound Desk: music check on import
**Decision:** After music is loaded (or chosen in the USB / folder panel), the player opens every song in the background and flags a problem when the file is empty, can't be played on this device (damaged or an unsupported format), or is under 5 seconds long. Problem songs are highlighted red in the list with the reason, and a "Music check" box at the bottom of the left panel shows progress, then "no problems found" (green) or the list of problems (red). Results are kept on the device. It can't catch a glitch partway through a song that otherwise opens normally.
**Why:** Rick asked (28 Nov) for all tracks to be checked for errors on import, highlighted red, with a notification box under the USB section.

## 2026-11-28 – Player name: Inspire MediaPlay
**Decision:** The sound-desk music player is called "Inspire MediaPlay" (page title, heading, installed app name; "MediaPlay" under the icon, where long names get cut off). It still lives at /player.
**Why:** Rick chose the name (28 Nov).

## 2026-11-29 – Hide section numbers and times until the program is set; music by day
**Decision:** A section's number is optional, so sections can be added before the program is worked out and numbered after entries close. Each competition has a "Program details for competitors" switch on its Details tab. While it's hidden, competitors (public page, enter page, cart, Square/PayPal line names, receipts, My entries) see each section's name, ages and fee only: no section numbers, sessions, days, times or item numbers, and the public printable program says it will be published later. Organisers always see everything. New competitions start hidden; competitions that existed before this change stay shown. The Music tab can also download one day's music (every session on that date) as one zip, in running order (item order), alongside the existing whole-event and per-session downloads.
**Why:** Rick asked (29 Nov) to leave sections unnumbered and keep days and times private until after entries close, and to download music per day with item numbers in order.
**Note:** This hides the details on the website's pages; the numbers aren't secret in the database (anyone could still see them by querying the public data directly). That's fine for "not final yet" information.

## 2026-11-29 – Inspire MediaPlay: choosing the sound output
**Decision:** A "Sound output" list above the volume lets the sound desk pick where the music plays (e.g. a USB sound card or the desk's input) in Edge or Chrome on Windows. The choice is remembered on the device. If it's unplugged, music plays through the computer's default output and a note says so. Browsers only show device names after the page has been allowed to use a microphone once, so a "Show device names" button asks for that permission and closes the microphone straight away (nothing is recorded). iPads can't choose an output from a web page, so on iPad the list says to use Control Centre.
**Why:** Rick asked for the option to choose the audio output (29 Nov).

## 2026-11-29 – Groups and troupes need at least 4 dancers
**Decision:** Each section's "Dancers per entry" (from–to) is the rule, and it is now checked for every entry. Sections with "group" or "troupe" in the name are set to at least 4 (existing sections were updated by the migration, and new ones default to 4; the organiser can still change a section by hand). Parents entering their saved dancers must tick enough dancers. Studio entries (studio name only) must now say how many dancers are in the entry for any section that isn't solo-or-any, and that number is checked against the section's limits; it's shown in the cart, on the receipt and in the entries report. A single dancer can't be put into a group or troupe section by mistake.
**Why:** Rick asked (29 Nov) that groups and troupes have a minimum of 4 dancers, and that no solo competitor can enter a group or troupe section by mistake.
**Note:** A studio's dancer count is what the studio types; there are no names behind it, so it can't be checked further. Organisers can see the count on each entry in the reports.

## 2026-11-29 – Headings in title case
**Decision:** Page and section headings, the competition tabs, the header links and the Inspire MediaPlay headings use title case: every word starts with a capital, except small joining words (a, an, and, as, at, but, by, for, from, in, of, on, or, the, to, with) unless they're the first word. Buttons and ordinary sentences stay as they are. Names typed in by organisers (competitions, sections) are shown as typed.
**Why:** Rick asked (29 Nov) for all headings to start with a capital letter, except joining words such as "and" and "to".

## 2026-11-29 – Copy a section to another competition
**Decision:** Each section on the Sections & Sessions tab has a "Copy this section to" box listing the organisation's competitions (including this one). The copy keeps the name, genre, age group, fee, age limits and dancer limits, and starts with no section number, no session and no entries, so the organiser can then change it (for example, turn a solo section into a troupe version). Entries are never moved between competitions, because each payment and receipt belongs to one competition.
**Why:** Rick asked (29 Nov) to move a section from one competition into another, and chose "copy" when asked.
## 2026-11-29 – Printable program: company logo, section titles, item numbers, placings version
**Decision:**
- Each organisation can upload a company logo (PNG, JPG or WebP, up to 2 MB) on its organisation page. Only owners (and Inspire admin) can change it. It's printed at the top left of every page of the printable program, and is a public image because it's printed on the program.
- Each section's title sits above its competitors. To keep the program short, each column holds at most 6 competitors (item number, then name); more go into further columns to the right (3 across, then wrapping below). A section is kept together on one page.
- Printable programs show the competitor's name only (no studio column). A studio entry's competitor name is the studio name. The organiser's Program, Music and Critiques tabs still show studios.
- Organisers get a second version, "Program with placings" (Reports tab, or the button on the program). It has a 1st, 2nd, 3rd, HC, HC line to fill in under every section. Competitors and visitors can't open it.
**Why:** Rick asked (29 Nov).
**Note:** Item numbers show "–" until items are numbered (Program tab, "Number items").

## 2026-11-29 – Section sponsors ("Brought to you by")
**Decision:** Each section can have an optional sponsor name and/or sponsor logo (Sections & Sessions tab, inside each section). When either is set, the printable programs show "Brought to you by" with the logo and name at the bottom right of that section, level with the last competitor when the right-hand column is free (otherwise just below the list), on one line. Sections with neither show nothing extra. Organisers and staff of the competition can change them. Sponsor logos are public images in the "logos" bucket. Copying a section doesn't copy its sponsor.
**Why:** Rick asked (29 Nov); some sections will be sponsored.

## 2026-11-29 – Print Program buttons on the Program page
**Decision:** The organiser's Program page has a "Print Program" box with "Print program" and "Print program with placings". Each opens the printable program in a new tab and opens the print window straight away (`?print=1`), so it can be printed or saved as PDF.
**Why:** Rick asked (29 Nov).

## 2026-11-29 – Competitors can print the program for their competitions
**Decision:** The competitor dashboard has a "Competition Programs" box listing only the competitions the person has entries in, each with "View program" and "Print program". The My Entries page also has a "Print program" button on each competition. Until the organiser turns on "Program details for competitors", it says the program isn't published yet.
**Why:** Rick noticed competitors had no clear way to get the program (29 Nov).

## 2026-11-29 – Program opens in its own tab
**Decision:** Every link or button that opens the printable program (dashboard View program, competition page, organiser Details and Reports) opens it in a new browser tab, so the page you came from stays open.
**Why:** Rick asked (29 Nov).
## 2026-11-29 – Voice critique recorder (Inspire MediaCritique)
**Decision:** Built like Inspire MediaPlay: an installable offline web app at /critique (plain files in public/critique, no sign-in, recordings kept on the device in IndexedDB, saved every second). It loads the existing "Download program CSV" (no new download), keeping only item numbers, names, sections, studios and sessions. Recordings come out as one zip named by item number ("12A - Jane Jones.webm"; iPads make .m4a) which the Critiques tab's bulk upload now opens directly. Only the newest recording per competitor is kept. An optional backup records the whole session alongside, saved separately ("Save backups"). Late competitors can be added in the recorder; ones without an item number are added on the portal with "Add critique".
**Why:** Rick asked (29 Nov) for the critique recorder; he chose offline web apps for venue tools on 28 Nov.

## 2026-11-29 – Critique scores are for organisers only
**Decision:** Adjudicator scores are typed into the recorder and exported as Scores.csv in the zip. Competitors never see scores. Bringing them into the portal (new table, organiser-only) is a separate step.
**Why:** Rick chose "Organisers only" (29 Nov).

## 2026-11-30 – MediaCritiques: name, file names, save to folder
**Decision:** The recorder is now "Inspire MediaCritiques". Each recording's file name ends with its section ("12A - Jane Jones - S1 Jazz Solo 10 and Under.webm"); the item number stays at the start so the portal's bulk upload still matches it. "Save critiques to folder" and "Save backups to folder" let the adjudicator choose a folder and write every file straight into it, with no folder per act (a file with the same name is replaced by the newest take). This works in Chrome and Edge on Windows; iPads can't save into folders, so those buttons give the zip instead. The zip buttons stay.
**Why:** Rick asked (30 Nov) after testing stage 1.

## 2026-11-30 – MediaCritiques: confirm each recording, flag problems
**Decision:** After Stop, each critique is checked on the device: it must open and play back, be about as long as it was recorded for, and the microphone must have heard more than near-silence. A green "Recording successful" box confirms it; otherwise a red box says what's wrong and the competitor shows "Problem" in the list (the earlier take, if any, is only replaced when the new one saved something). While recording, a disconnected microphone, the recorder stopping by itself, data not arriving for 6 seconds or the device running out of space are flagged straight away. The backup recording is watched the same way (15 seconds without data); if it stops for any reason, or was cut off when the recorder closed, a red flashing banner across the top says so with a Restart backup button. Very long recordings (over 10 minutes) are only checked to open, not fully decoded, to spare iPad memory.
**Why:** Rick asked (30 Nov) for a confirmed successful record, and errors flagged for recordings and the backup.

## 2026-11-30 – MediaCritiques layout
**Decision:** Settings run across the top (microphone and level on the left, backup recording in the centre, adjudicator name on the right). Below, the competitor list fills the left side and scrolls on its own, so more names are visible; the recorder (Up now, timer, result, Record / Stop / Next, score) is a smaller box on the right. On a phone everything stacks, recorder first. Backup buttons shortened to "Save to folder" and "Save as zip".
**Why:** Rick asked (30 Nov) with a marked-up screenshot.

## 2026-11-30 – MediaCritiques storage folder
**Decision:** Each time the recorder opens, a "Voice Critique Storage Folder" box asks to confirm the remembered folder ("Use <folder>") or choose a different one ("Not now" skips). Once confirmed, every critique is written into that folder as soon as Stop is pressed and checked (same name as the export, so a re-record replaces the old file), along with each backup when it's stopped and Scores.csv whenever a score changes. Recordings already on the device are copied in when the folder is chosen. The top bar shows "Saving critiques into: <folder>". If writing to the folder fails (drive unplugged, no space), the result box says so; the recording is still kept on the device. Deleting a recording in the app does not delete the file in the folder. Works in Chrome/Edge on Windows; iPads can't save into folders, so the box explains to use Export recordings (zip).
**Why:** Rick asked (30 Nov) for all voice critiques to be stored in a pre-designated folder, confirmed when a session opens.

## 2026-11-30 – MediaCritiques backup: new file every 4 hours
**Decision:** While the backup is running, every 4 hours it starts a new file: the next file starts recording first, then the previous one is closed, saved on the device and (if a storage folder is in use) written into the folder, so there's no gap. The backup box shows a green "New backup file N started at <time>…" note and the status line says which file is recording. The watchdog doesn't count the changeover as a failure.
**Why:** Rick asked (30 Nov), to keep backup files a manageable size over a long competition day.

## 2026-12-05 – Music download by competition day, always shown
**Decision:** The Music tab always has a "Download by Competition Day" list: every day that has a session, how many items have music, and a download button for that day (in item order, all sessions that day). Before, day buttons only appeared when two or more days already had music. If no session has a day, it explains how to set one. Songs in sections without a session day are counted and only included in "Download all music".
**Why:** Rick asked to download music by specific event day (5 Dec).
