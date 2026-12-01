# Prompt pool · 提示池

[![npm version](https://img.shields.io/npm/v/dsh-prompt-pool.svg)](https://www.npmjs.com/package/dsh-prompt-pool) [![dshfind](https://dshfind.com/api/badge/Ganttfly/dsh-prompt-pool)](https://dshfind.com/en/plugins/Ganttfly/dsh-prompt-pool?ref=badge)

Annotate a long conversation in place, turn the marks into prompts, and keep them ready to send in
order. Nothing runs until you release it.

Agent work breaks between messages: a passage you want to come back to, a prompt you keep reusing, a
sequence to run. The pool keeps the note, the wording and the next action next to the conversation.

![Annotating a reply, then reviewing the checked notes in the pool's Annotations page](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/annotations-review.png)

![The Prompts destination: the current workspace's prompts and the send queue](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/prompts-send-queue.png)

**How it works**, the card the plugin ships — annotations on the left, the pool on the right:

![The built-in help card: annotations on the left, prompts on the right](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/help-card.zh.png)

- Three destinations in the right sidebar page — **Annotations** (this session), **Prompts** (this
  workspace only) and **Shared** (across workspaces) — with a scope hint on the destination row and the
  page opening on annotations
- Segmented trigger beside the composer: the brand cap opens the page, the **Annotations** and **Prompts**
  menus lead to it too, and a host without a sidebar gets the composer panel instead
- Annotate while you read, two ways: right-click **Select to annotate** for the exact words, or
  **Continuous** to click block after block with the pick never ending; both open the editor bubble in
  place, keep images with the note, and default the next note to the kind you just used
- Notes live on the **Annotations** page: locate the passage, insert one into the composer, edit its kind
  and text in place, or file it as a prompt; a new note is revealed with a **Just added** marker
- **Summarize in one click** folds the checked notes into one numbered prompt in the **Prompt preview**
  card — **Plan first** / **Execute now** per row, an editable prompt with a per-kind response
  contract, then **Cancel** / **Save as prompt** / **Send**
- Filing a note as a prompt opens the pool's own editor with the 【Original】 / 【Annotation】 body, a blank
  title, the type that answers the note's kind and its images; the standalone save sheet stays the
  fallback for hosts without a sidebar
- Prompts carry one optional type (decision / question / opinion / idea / supplement / to-do /
  inspiration) shown as a badge before the title
- One always-open card at the foot of the prompt list: a status line (**N queued**, the workspace, **Clear**,
  **Send**), the queue row by row, and an input box shaped like the composer. Every prompt row carries a
  checkbox; ticked rows compile into the box in list order and each grows a **Plan first** / **Execute now**
  pair, so one batch can mix both — marked entries carry an inline tag and the opening contract switches to
  the execute form. The body rebuilds from the ticks and those choices unless you edited it, in which case it
  offers **Regenerate**; an optional note says how the parts relate. **Add to queue** folds the box into one
  queued entry, **Send** sends it, **Save as prompt** parks it in the pool, and **Undo** puts the used prompts
  back
- Send queue for prompts only: **+** adds a row at a time, rows move, edit or remove (a queued row is a
  pending send, so it cannot create or copy), a release shows progress and Stop, anything unsent stays in the
  queue, and an empty queue keeps only the status line
- Shared pool keeps the built-in and custom groups; a family can be expanded, folded into one tab with its
  groups as chips, or hidden, and mixed lists name each row's group
- Starter prompts follow the host language; Settings can reset them in the current interface language,
  keeping edited built-ins as ordinary items
- Settings is one page with **Annotations** (three retention switches, each with Undo) and **Prompts**
  (three retention switches — insert, add to queue, send — all off by default, plus built-in reset, group
  order and display) sections
- Right-click on selected conversation text to copy it or save it into a group (the last destination leads
  the menu), and confirmations with undo for deletes and clears

Requires DSH >= 0.2.0-rc.1 (verified on 0.2.2-rc.1). This is a **bundle**: install the package, then
enable it in Settings → Plugins.

```powershell
dsh plugin add dsh-prompt-pool --profile <profile>
```

Full documentation: <https://github.com/Ganttfly/dsh-prompt-pool#readme> ·
[中文说明](https://github.com/Ganttfly/dsh-prompt-pool/blob/main/README.zh.md)

## Known limitations

- Non-image attachments are not captured (the toast reports how many were left behind).
- Reference chips (`@file`, `@session`) are stored and re-inserted as text, not clickable chips.
- A capture copies; it does not clear the composer.

MIT
