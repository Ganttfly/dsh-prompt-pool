# Prompt pool · 提示池

[![npm version](https://img.shields.io/npm/v/dsh-prompt-pool.svg)](https://www.npmjs.com/package/dsh-prompt-pool) [![dshfind](https://dshfind.com/api/badge/Ganttfly/dsh-prompt-pool)](https://dshfind.com/en/plugins/Ganttfly/dsh-prompt-pool?ref=badge)

English | [中文](README.zh.md)

*Annotate a long conversation in place, turn the marks into prompts, and keep them ready to send in order.*

A prompt staging pool for DeepSeek Harness. Keep a half-written prompt out of the agent's way until it is
ready, and line up the prompts you want to run next.

It sits in two places: a split trigger beside the composer, and a page in the right sidebar with three
destinations — **Annotations**, **Prompts** and **Shared**.

## Screenshots

![Annotating a long reply, then reviewing the notes on the pool's Annotations page](docs/images/annotate-and-review.png)

**Read, mark it, then send one instruction.** Right-click a selection and pick **+ Annotate** to pin
a note to those exact words, or pick **Start paragraph annotation** and click assistant blocks one after another: an amber
outline and a `Paragraph · 42 chars` label mark the block before the note lands, and the pick keeps running,
so the next block is one click away. The **Annotations** page lists the session's notes in transcript order. It
starts in single mode: work one note at a time — locate it, insert it into the field at the foot, edit or file it.
Tap **Multi-select** in the header to tick a batch instead: row actions fold away, the field compiles the ticks
into one prompt, and the ticked note swaps in a **Plan first** / **Execute now** pair where its actions sat — a note routed to **Execute now**
carries an inline marker, and the prompt stays editable before **Save as prompt** or **Send**. Multi-select swaps
itself for **Exit multi-select**, **Select all** and **Clear selection**; the two batch entries never show at once
— **Start paragraph annotation**, the chip inside the field next to **Save as prompt**, steps aside in
multi-select, and **Multi-select** steps aside while a paragraph pick runs. A running pick relabels that
chip **End paragraph annotation** so the same one stops it. First-run guidance shows one thing at a time: an
empty list itself is the guide: a large centred “No annotations yet”, then two left-aligned ways in below
(select words and right-click, or open **Start paragraph annotation** in the field), with no tip above it, and once notes exist the list carries the one-line right-click
tip instead, dismissible for good. The first saved note adds a one-time toast and retires that tip.

![Seven notes ticked and routed to Plan first, compiled into one summarized prompt](docs/images/annotations-multiselect.png)

**Tick seven, get one instruction.** In multi-select every row carries its own **Plan first** / **Execute now**
choice at its end, the notes already filed as prompts keep their green **Saved to** marker, and the field compiles
the batch into one prompt: a **[Summarized annotations]** contract first — answer each note by kind, keep the
numbering, change nothing unless that row was routed to execute — then one numbered block per note, `Agree-1`
above 【Original】 and its 【Annotation】. The foot line says how big the thing you are sending is:
`7 picked · about 874 chars`.

![The Prompts destination: this workspace's prompts and the send queue holding five of them](docs/images/prompts-and-queue.png)

**Prompts belong to the current workspace, and the foot of the page is where they go.** Each row leads with
its optional type badge — Decision, Question, Opinion, Idea, Supplement, To-do or Inspiration — after the
checkbox, and clicking the title opens the editor. The list starts in single mode: no checkboxes, and each row keeps insert, queue, edit
(`+`), duplicate and delete; a pencil at the head of that lane opens the editor. **Multi-select**, the header’s only button now, puts a checkbox on every
row, folds those actions away, and gives a ticked row its **Plan first** / **Execute now** pair in their slot — ticking adds
no line and moves no text — then swaps itself for **Exit multi-select**, **Select all** and **Clear selection**; leaving it clears the
ticks and hides the checkboxes. A bin beside them empties the current list — it asks first, and the toast offers an undo. One card sits at the
foot of the page: a status line (`N / 20 queued`, the workspace, **Clear**, **Send**), the queue
listed row by row — folded away by the chevron at the head's right edge, which leaves the count and the chevron and folds **Clear** and **Send** with the rows, opened the same way — and an input box shaped like the composer. In multi-select, ticked rows compile into that box in list order;
The queue icon in the box folds it into a single queued entry, **Send** sends it, and **Save as prompt** parks it in the list. A queued row wears the mark of
what it is — a prompt's own type, the review glyph for a summarized batch, an annotation's kind — instead of
repeating the word. A row filed from a note keeps both halves of it, 【Original】 over 【Annotation】, so the
queue still reads back to the passage it came from.

![The editor open on a to-do prompt: type chips, two attached images and the character counter](docs/images/prompt-editor.png)

**A prompt is its body plus what it carries.** The editor opens in place of the row: seven type chips
(decision, question, opinion, idea, supplement, to-do, inspiration), one at a time, and the row behind it wears
that badge; the pictures attached to the body, each with its own remove button; the `@` reference hint and the
`100 / 1000` counter under the text; and the group the prompt will land in. **Cancel** and **Save** close it —
nothing is sent from here.

![The Shared destination: five cross-workspace prompts under their group chips, with the send queue waiting at the foot](docs/images/shared-groups.png)

**Shared** is the cross-workspace pool: frequent / notes / templates built in, plus your own groups. A family
can be expanded, folded into a single tab, or hidden; folded, its groups stay as chips with their counts, and
the family tab itself means the whole family. A list that mixes groups ends each row with its group name.
Hiding the custom family also removes the **+**: a new group needs a tab to land on.
The header row spells out the scope of the destination in view — **Prompts · This workspace only**,
**Annotations · This session only**, **Shared · Shared across workspaces** — in the amber or blue of the tab
it describes.

![The help card built into the plugin: annotations on the left, prompts on the right](docs/images/help-card.zh.png)

**The help card ships with the plugin.** **How it works**, in the page and panel headers, opens this two-column
card whenever the pool needs explaining. The left half is annotation: a long reply is hard to read and the
questions, decisions and ideas in it scatter — select the words and right-click **+ Annotate**, or start
**Start paragraph annotation** and keep clicking passages, then summarize the checked notes into one prompt. The right half is the
pool: jot an idea down as it comes, save an instruction once and send it whenever, and line several steps up in an
ordered queue so multi-step work stays manageable. (The screenshot shows the Chinese UI; the card is localized,
and so is everything around it.)

## Why a prompt pool?

Working with an agent is rarely one prompt. The friction sits between messages:

| Where it hurts | What the pool does |
|---|---|
| You are still shaping the prompt, but the send button is one keystroke away. | Park the draft in a group; nothing runs until you release it. |
| The next prompts are already in your head, and retyping them breaks the sequence. | Queue them in order and release one by one, with progress and Stop. |
| A long answer needs a precise reply on one sentence, not a vague “looks good”. | Annotate the passage inline; the note stays on the exact words and can be reviewed alone or merged into one quoted instruction. |
| The constraint lives in an earlier message or another workspace. | Right-click capture saves to the current workspace or the shared pool, so project-specific prompts stay with the project. |

The goal is not another notes app. It is to keep the context, the exact wording and the next action next to
the conversation, so the agent gets a precise instruction and you do not lose the thread.

## Features

- **Staging instead of sending** — a draft parked in the pool stays inert; nothing reaches the agent until
  you release it. **Save as prompt** lives in the composer's **Prompts** menu: it copies the composer's text and
  images into the current workspace or a shared group (a small picker offers both) and leaves the composer
  text in place. The page header carries no copy action of its own, so the command sits beside the text it
  copies.
- **The send queue** — prompts only, and only where prompts live: the **Prompts** and **Shared**
  destinations and the panel's **Prompts** mode. The queue icon on a row adds it, one at a time; the queue icon in the
  composer folds the box's text into one entry. Rows can be moved up or down, edited or removed — a queued row
  is a pending send, not a second place to file prompts, so it cannot create or copy anything. A workspace
  holds at most twenty queued rows, printed as `N / 20` in the status line; a twenty-first add says the queue is
  full instead of pushing an older row out. The queue
  belongs to the current workspace, so a prompt added while a session is open still waits for whichever
  session you send from; the head always names it in bold, centred, as `Workspace: name`. Sending writes
  each prompt to the host's session queue and waits for the previous one to be accepted; on a host without that
  queue it types into the composer instead. A release shows progress and a **Stop** control. Anything that does
  not make it stays in the queue — nothing is moved back into the pool behind your back. Empty, the queue is still the same dashed strip with `0 / 20` in its head, so the bottom of
  the list never shifts under the pointer.
- **One box, two exits** — the foot of the page is a single always-open card: a status line, the queue (folded
  from the chevron at its head), and an
  input box shaped like the composer. The prompt list opens in single mode; tap **Multi-select** and every row
  carries a checkbox. Ticked rows compile into the box in
  list order, and enough rows grow a **Plan first** / **Execute now** pair on the row itself, defaulting to the
  plan. The choice sits inside the row it governs, so a batch can mix both. Entries marked **Execute now**
  carry an inline marker and the opening contract switches to match; the plan-first contract then says the
  marked ones are the exception. The body is regenerated as ticks or per-row choices change, unless you edited
  it yourself, in which case the box offers **Regenerate** instead of overwriting your words. The **+** at the
  box's lower left — or an image pasted with **Ctrl+V** — adds images to the batch: thumbnails sit above the text
  and ride along with Send, the queue
  or Save as prompt (up to six).
  **Save as prompt** files the compiled batch in the list you are viewing — the
  current workspace, or the shared-pool tab you picked — and opens the new row for editing right away. **Send** goes straight out, never through the host's
  composer, and the toast offers **Undo** for the
  prompts it used up. **Insert** writes that row's body into this same box, appended after whatever is already
  there, and its pictures join the field's strip — so several rows can be stacked before you send, images and
  all, and it never touches the host's composer. Ticks and a
  queued entry may overlap: sending twice sends twice, and the retention switches decide what leaves the pool,
  not the plugin.
- **Retention switches** — three, one per way a prompt can be used: after **insert**, after **add to queue**,
  after **send**. All three are off by default: each action consumes the entry and removes it from the pool at
  that moment, with an **Undo** toast. Turn one on to keep a copy — handy for a standing instruction you insert
  over and over.
- **Annotate while you read** — select a passage in an assistant reply and right-click **Select to
  annotate**, then pick a kind from the submenu: note, question, agree, disagree, idea, additional info or
  to-do. Write up to 500 full-width or 1,000 half-width characters, or leave the body empty for a
  glyph-only badge. The badge lands right after the passage with a matching underline, and each kind keeps
  its own vivid color across the badge, the inline chip and the underline. Click the badge — or the
  annotated words themselves — to reopen its bubble. Images can be added from the bubble or pasted in.
- **Point at a block** — **Start paragraph annotation** in the field, beside **Save as prompt**, or the first row of the composer's
  **Annotations** menu, starts a block picker. Only assistant replies are eligible: a paragraph, list item,
  heading, quote, code block or table cell draws an amber outline and a size label under the pointer, and a
  click adds a note and opens its editor bubble beside the block. The pick never ends, the right sidebar
  keeps its state, and the annotation list is not pulled into edit mode. Saving commits even an empty body;
  closing an untouched bubble discards the pick instead of leaving an empty badge. Clicking a block that
  already has a note opens that note. The bottom bar only reports `N added` and offers **Done**; Esc or a
  click outside the conversation leaves the mode. Your own messages, image-only and empty blocks are
  refused, and the picker stays inside the conversation, so the composer and turn rail still work.
- **Consecutive notes keep their kind** — a kind picked in a bubble becomes the default for the next pick,
  and the picker starts on the kind last used on that page (initially **Note**). A right-click annotation
  with no pick made starts as **Agree**.
- **The Annotations page** — the session's notes in transcript order, starting in single mode: no checkboxes,
  the row chrome is on — **Locate the passage**, **Insert into the field**, **Save as prompt** and the trash
  icon — and clicking a note's body changes its kind and text in place; the quoted passage stays read-only.
  The **Multi-select** button in the header puts a checkbox on every row and folds
  the row actions away; it turns into **Exit multi-select**, **Select all** and **Clear selection** while the
  batch is open, and **Start paragraph annotation** in the field hides until you leave. Starting a pick relabels
  it **End paragraph annotation**, so the same chip ends it.
  A newly added note scrolls into view and wears an amber **Just added** marker for a few seconds; saved notes
  keep a green marker. Notes belong to their session, survive reloads, and never appear in another conversation.
- **The shared field** — the Annotations page ends in one always-open field, shared with the Prompts page, but
  it never shows the queue. In **Multi-select**, ticked notes compile in list order into one prompt, one numbered
  block per note (its ID kept as `Agree-1`, `Question-2`, …). The prompt opens with the response contract, one
  instruction per line: answer every annotation by kind and keep its ID; respond only, never touch files or
  tasks, unless the item carries an 【Execute now…】 marker; when executing, finish that item's answer first,
  then do exactly what was asked and report; ask instead of guessing when a quote is only an option or an
  incomplete fragment. A tick or a route change rebuilds the text — unless you edited it, in which case a
  **Regenerate** offer appears instead of overwriting your words. A ticked note grows the **Plan first** /
  **Execute now** pair, and **All** / **Clear** sit beside the selected count. In single mode, the row's
  **Insert** puts that one note into the same field and the field follows whichever row you inserted last —
  it reads as that note's **【原文】** passage and **【批注】** line, with the execute marker when routed that
  way, and never wears the **【汇总批注】** contract that a ticked batch compiles into.
  Annotations never enter the send queue; **Send** hands the batch straight to the session and **Save as
  prompt** files it as an ordinary prompt. After a send the field clears, the ticks clear, and the notes follow
  the send-retention switch. The **+** at the field's lower left — or an image pasted with **Ctrl+V** — adds
  images: thumbnails span the frame above
  the text, click one to open or its ✕ to drop it, and they ride along with Send, the queue, or Save as prompt
  (up to six). Pictures that belong to the ticked notes join the same strip — they go out with the batch but
  are not removable from the field, because the note keeps them.
- **Filing a note as a prompt** — with a sidebar page present, the pool switches to **Prompts** and opens its
  own editor with the draft written: a two-line 【原文】 / 【批注】 body, a blank title, the type that answers
  the note's kind (an agreement files as a decision, a disagreement or a comment as an opinion, the rest by
  name) and the note's images carried over. The standalone save sheet remains the
  fallback: composer-panel hosts, a session without a workspace, or a draft the page is already holding.
  Source session, node and quote are never stored on the prompt.
- **Composer panel** — a brand row with the pool mark, its name, pin and close; search, the current
  workspace's prompts, per-row **Insert**, the queue icon, **Edit**, duplicate and delete, and the shared send queue. It opens
  in **Annotations** mode; **Prompts** mode is where prompts and the queue live. Both editors share one card
  — title row, kind chips, body, meta row, action row — so a note and a prompt keep the same rhythm; the
  add-image plus sits inside the body field, the body is measured in display cells with a live count, and
  `@` references files. Switching items with unsaved edits asks whether to keep editing, discard or save and
  switch. Drag the top edge for height, the left edge for width; pinning keeps it open over the
  conversation. Help and **Settings** sit beside search.
- **Sidebar page** — the full workbench over the same data, with **Annotations**, **Prompts** (current
  workspace only) and **Shared** (built in and custom groups) as destinations, opening on annotations.
  Shared group tabs sit on a row of their own between the destinations and the search field, and the page
  uses the full width of its host.
- **Composer trigger** — a split bar. The brand cap opens the sidebar page and leaves its destination alone;
  the **Annotations** menu offers **Start paragraph annotation** and the annotations view; the **Prompts** menu offers
  **Save as prompt** and the prompts view. Each tray row wears its own mark — a pointer, the
  annotation bubble, a tray, a boxed plus, the prompt chevron — and the two menus draw in their own accent.
  On hosts without a right sidebar the cap and both menus open the panel instead.
- **Right-click to save** — select text in a reply or in one of your own messages, then right-click: the menu
  offers **Copy** and **Add to the prompt pool**, whose submenu lists the groups on show. Picking one stores
  the selection there; the group used last time leads the submenu. Shift+F10 opens the same menu, and a
  right-click without a selection keeps the browser's own.
- **Groups** — the shared pool keeps frequent / notes / templates built in, plus your own categories; each
  workspace has its own prompt pool instead of a global workspace group. A family can be expanded, folded
  into a single tab, or hidden, and each family states its three choices on its own row. Folded, its groups
  appear as chips with their counts on a quieter track underneath; a chip narrows the list to that group and
  new items land in it, and clicking the active chip again — or the family tab — widens the list back. A
  family with one group shows no chips. The **All** tab can be hidden too.
- **Localized starter prompts** — a new pool is seeded in the host language, and Settings → Prompts can
  reset the built-in set in the current interface language: edited built-ins are kept as ordinary items when
  the box is ticked, custom items and the queue are left alone, and the button's hover text names the
  language it will reset into.
- **Settings** — one destination page with three sections, opening on **Annotations**. **Annotations** holds
  the three retention switches in action order — keep a note after inserting it into the field, after it is
  filed as a prompt, and after a summary sends it away; all three are off by default, and when a switch is off
  the marks leave the list while the toast offers **Undo**. **Prompts**
  holds three in the same order — keep an item in
  the pool after inserting it, after adding it to the queue, and after sending a summary; all three are off by
  default, so each action consumes the entry at that moment and the toast offers **Undo**. **Shared pool** is its
  own section for how shared-pool groups are shown: which families show, their order, and whether the **All** tab
  appears, plus the built-in reset. Hidden both, the group strip disappears and the shared view simply lists
  every shared prompt. **Reset** at the right end of the section tabs puts every setting back to its starting value; prompts,
  annotations and the queue are untouched. The plugin card carries only the
  a one-line description, then version, author and repository — with the version on its own first line. Workspaces no longer have their own
  settings page: save and capture destinations are the current workspace plus the shared pool.
- **Guarded destructive actions** — deleting an item, clearing the queue and removing a queued entry all ask
  first; deletes and clears can be undone from the toast.
- **Chinese and English** — every label follows the harness language, including the sidebar tab name, and
  the two languages differ only in wording, never in layout.

## Install

The package is on npm as [`dsh-prompt-pool`](https://www.npmjs.com/package/dsh-prompt-pool). Once the
community market has indexed it, install it from the plugin market in Settings, or from the CLI:

```powershell
dsh plugin add dsh-prompt-pool --profile <profile>
```

A tarball works the same way:

```powershell
dsh plugin add ./dsh-prompt-pool-<version>.tgz --profile <profile>
```

Then enable the bundle in **Settings → Plugins**. The plugin is a bundle; installing the package alone
does not turn it on.

## Usage

1. Click the **Prompt pool** trigger beside the composer, or open the sidebar page.
2. Open the trigger's **Prompts** menu and pick **Save as prompt**: a small popup offers the current workspace
   and the shared-pool groups, and the toast names the destination. The composer keeps its text.
3. To keep a passage instead, select it in a conversation and right-click **Add to the prompt pool**, then
   pick a group.
4. To comment on what you read, right-click a selection and choose **+ Annotate** — or start
   **Start paragraph annotation** from the field at the foot of the Annotations page and click block after block. Pick a kind,
   write your note, save. The
   **Annotations** page collects them and starts in single mode: **Locate the passage** scrolls back to the
   words, **Insert** puts that one note in the field at the foot, the **Save as prompt** icon opens it as a draft,
   and clicking a body edits it in place. Tap **Multi-select** to tick notes instead; the shared field builds one
   prompt, each ticked note offers **Plan first** or **Execute now**, edit it if needed, then **Save as prompt**
   or **Send**. While a pick is running, **Start paragraph annotation** reads **End paragraph annotation**.
5. Press the queue icon on a prompt row to queue it — one row at a time, in the order you add them — or tap
   **Multi-select** in the header, tick several rows and press the queue icon in the box to fold them into
   one entry. The queue lists under the status line; reorder with the arrows, then **Send**. Anything refused
   stays in the queue.
6. Or tap **Multi-select** and tick prompts to let the input box at the foot build the batch: ticked rows grow
   their own **Plan first** / **Execute now** pair — leave a row on the plan and it only asks for an approach,
   switch it and the entry is marked for immediate execution. The box rebuilds from the ticks and those choices
   as you change them — one numbered block per prompt. Edit the body
   if you like, then **Send** (or **Save as prompt** to park it); the prompts it used leave the pool unless
   the matching retention switch is on.

## Compatibility

- DSH **>= 0.2.0-rc.1**; verified on **0.2.2-rc.1**.
- The right-click menu needs the conversation text-interaction service, present on 0.2.2-rc.1. A host
  without it keeps the native menu; the panel, the page and capture are unaffected.
- The sidebar page uses the native right-sidebar tab registry when the host provides it (DSH 0.2+).
  On hosts without it the plugin falls back to [`dsh-better-sidebar`](https://github.com/omdsh-dev/DSH-better-sidebar).
  With neither, the composer panel and the settings page still work.

## Data

- Items and settings: `localStorage["dsh.prompt-pool.v1"]`.
- Annotations: `localStorage["dsh.prompt-pool.notes.v1"]`.
- Pool images: IndexedDB `dsh-prompt-pool-images.v1`.
- Before a schema upgrade, the previous payload is copied once to
  `localStorage["dsh.prompt-pool.v1.backup"]`.
- If a write fails (storage full or blocked), both views say the change was not saved.
- Image bytes that nothing references are deleted on startup; an image removed and saved is deleted
  immediately.

Uninstalling the plugin does not delete these stores, so reinstalling later brings the pool back.
Clearing them removes the pool for good.

## Known limitations

- **Non-image attachments are not captured.** The composer's browser files are reachable, but the pool
  only stores images; a capture reports how many attachments were left behind.
- **Reference chips come back as text.** A saved item that referenced a file or a session keeps the
  reference text (so the model still sees it), but inserting it back writes plain text rather than a
  clickable chip — the host exposes no API to rebuild one.
- **The right-click menu covers conversation text only.** Replies, your own messages and expanded
  reasoning are selectable sources; tool cards, the sidebar and the composer keep their own menus.
- **Right-clicking a selection replaces the browser's own menu.** The menu carries Copy itself, but the
  browser's Search / Translate / Inspect rows are not available from it.
- **Annotation cards follow the rendered text.** A note on a folded or unmounted reply keeps its row in
  the pool's Annotations page, but has no badge or highlight until that text is rendered again; locating,
  inserting and filing still work.
- **A bubble can cover the lines below its passage.** It hangs right after the end of the passage, so a
  note on a short line may overlap the following lines to its right; the Annotations page always keeps the
  full list.
- **A capture does not clear the composer.** It copies; use the editor's own clear to remove the text.

## Development

```powershell
npm run check                       # lint + the whole suite, as CI runs it
npm run lint                        # syntax, version pin, locale parity and dead keys
npm test                            # the whole suite through tools/run-tests.js
node tools/smoke.js                 # module loads, slots register, locale retitle, version pin
node tools/render-smoke.js          # every slot renders; panel and settings structure checks
Get-ChildItem tools/verify/*.js | ForEach-Object { node $_.FullName }   # behavioural checks
```

GitHub Actions runs the same `npm test` on every push and pull request.

The panel's box model is measured in a real browser instead of by eye. It needs playwright on
`NODE_PATH` and a `react`/`react-dom` copy to serve — install those once into `%TEMP%\pp-harness`, or
point `PP_VENDOR` at a `node_modules` that has them:

```powershell
pnpm --dir "$env:TEMP\pp-harness" add react@18 react-dom@18
$env:NODE_PATH = "$env:DSH_PROFILE_DIR\node_modules"
node tools/panel-geometry/run.js --viewport 1280x760 --composer 0.34 --drag --shot panel-height
node tools/panel-geometry/run.js --viewport 1280x900 --composer 0.9 --tray 6 --shot queue-card
```

`--composer` puts the composer partway up the window (a new session). The mock keeps a top bar above a
clipping conversation pane, so the run fails when the panel's header ends up clipped or scrolled out of
its own box. `--tray N` seeds the send queue, and the run then fails when a short queue already scrolls.

The package lives in `plugin/`; `tools/` is development-only, and `_shots/` is a local screenshot
scratch folder that stays out of the repository.

## License

MIT
