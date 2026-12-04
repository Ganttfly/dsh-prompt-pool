# Prompt pool · 提示池

[![npm version](https://img.shields.io/npm/v/dsh-prompt-pool.svg)](https://www.npmjs.com/package/dsh-prompt-pool) [![dshfind](https://dshfind.com/api/badge/Ganttfly/dsh-prompt-pool)](https://dshfind.com/en/plugins/Ganttfly/dsh-prompt-pool?ref=badge)

*Annotate a long conversation in place, turn the marks into prompts, and keep them ready to send in order.*

Nothing runs until you release it. Agent work breaks between messages: a passage you want to come back
to, a prompt you keep reusing, a sequence to run. The pool keeps the note, the wording and the next action
next to the conversation.

![Annotating a long reply, then reviewing the notes on the pool's Annotations page](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/annotate-and-review.png)

![Seven notes ticked and routed to Plan first, compiled into one summarized prompt](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/annotations-multiselect.png)

![The Prompts destination: this workspace's prompts and the send queue holding five of them](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/prompts-and-queue.png)

![The editor open on a to-do prompt: type chips, two attached images and the character counter](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/prompt-editor.png)

![The Shared destination: five cross-workspace prompts under their group chips, with the send queue waiting at the foot](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/shared-groups.png)

**How it works**, the card the plugin ships — annotations on the left, the pool on the right:

![The built-in help card: annotations on the left, prompts on the right](https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/help-card.zh.png)

- Three destinations in the right sidebar page — **Annotations** (this session), **Prompts** (this
  workspace only) and **Shared** (across workspaces) — with a scope hint on the destination row and the
  page opening on annotations
- Segmented trigger beside the composer: the brand cap opens the page, the **Annotations** and **Prompts**
  menus lead to it too, and a host without a sidebar gets the composer panel instead
- Annotate while you read, two ways: right-click **+ Annotate** for the exact words, or
  **Start paragraph annotation** to click block after block with the pick never ending; both open the editor bubble in
  place, keep images with the note, and default the next note to the kind you just used
- Notes live on the **Annotations** page, which starts in single mode: no checkboxes, and the row chrome is
  on — locate, insert, file and delete. The **Multi-select** button in the header puts a checkbox on every row
  and hides the row actions; it swaps itself for **Exit multi-select**, **Select all** and **Clear selection**
  while the batch is open. **Start paragraph annotation** lives in the field, beside **Save as prompt**, and
  hides in multi-select. The two batch entries never show together. While a pick is running, it reads
  **End paragraph annotation** and ends it. A new note is revealed with a **Just added** marker. First-run
  discovery shows one thing at a time: an empty list is a two-line onboarding card, a list with notes carries
  the dismissible right-click tip, and the first saved note shows a one-time toast
- In **Multi-select**, ticked notes compile into the always-open field at the foot — one numbered prompt with
  a per-kind response contract, each ticked note offering **Plan first** / **Execute now** — then **Save as
  prompt** or **Send**; the field never shows the send queue and no annotation is ever queued
- In single mode, **Insert** puts that one note into the same field, which then shows only that note;
  inserting another row swaps it, and the one note can be edited, regenerated, saved or sent
- Filing a note as a prompt opens the pool's own editor with the 【Original】 / 【Annotation】 body, a blank
  title, the type that answers the note's kind and its images; the standalone save sheet stays the
  fallback for hosts without a sidebar
- Prompts carry one optional type (decision / question / opinion / idea / supplement / to-do /
  inspiration) shown as a badge at the head of the row, after the checkbox
- One card at the foot of the prompt list: a status line (**N / 20 queued**, the workspace, **Clear**,
  **Send** and a chevron that folds the queue away), the queue row by row, and an input box shaped like the
  composer. The prompt list starts in single
  mode; the header's **Multi-select** puts a checkbox on every row and swaps itself for **Exit multi-select**,
  **Select all** and **Clear selection** — leaving it clears the ticks. Ticked rows compile into the box in list
  order and each grows a **Plan first** / **Execute now**
  pair, so one batch can mix both — marked entries carry an inline tag and the opening contract switches to
  the execute form. The body rebuilds from the ticks and those choices unless you edited it, in which case it
  offers **Regenerate**. A **+** at the box's lower left — or an image pasted with **Ctrl+V** — attaches images:
  thumbnails sit above the text and
  travel with **Send**, **Add to queue** or **Save as prompt** (up to six). Pictures of the ticked annotations
  join the same strip and leave with the batch; they are read-only there, since the note keeps them. Inserting a
  row appends its body, and
  its pictures, to the box. The queue icon in the box folds it into one
  queued entry, **Send** sends it, **Save as prompt** files it in the list you are viewing and opens its row for editing (the workspace,
  or the shared tab you picked), and **Undo** puts the used prompts
  back
- Send queue for prompts only: the queue icon adds a row at a time, rows move, edit or remove (a queued row is a
  pending send, so it cannot create or copy), a workspace holds at most twenty rows and a fuller queue says so
  instead of growing, the header chevron folds the list down to its status line and opens it again, a release
  shows progress and Stop, anything unsent stays in the
  queue, and an empty queue keeps only the status line
- Shared pool keeps the built-in and custom groups; a family can be expanded, folded into one tab with its
  groups as chips, or hidden, and mixed lists name each row's group
- Starter prompts follow the host language; Settings can reset them in the current interface language,
  keeping edited built-ins as ordinary items
- Settings is one page with three sections: **Annotations** (three retention switches, in action order — insert,
  save as prompt, summary — each with Undo), **Prompts** (three retention switches — insert, add to queue, send —
  all off by default), and **Shared pool** (which group families show, their order, whether the All tab appears,
  and the built-in reset); **Reset** restores every setting without touching the pool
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
