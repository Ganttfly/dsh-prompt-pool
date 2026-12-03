// Proves the composer trigger and the annotation surfaces explain what they do:
// the labels stay short, and each hover text says what pressing the control will
// produce instead of repeating its label back at the reader.
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'plugin', 'client.js'), 'utf8');

const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };
const has = (needle) => source.indexOf(needle) >= 0;

// The four trigger tooltips: one per control, each longer than its label.
for (const key of ['tip.pool', 'tip.notes', 'tip.noteCount', 'tip.prompts']) {
  check(has(`'${key}':`), `the ${key} text is missing from the locale tables`);
  const rows = source.split(`'${key}':`).length - 1;
  check(rows === 2, `${key} is written ${rows} time(s); the Chinese and English tables need one each`);
}
check(has("title: translate('tip.pool')"), 'the brand cap still has no hover text');
check(has("title: translate('tip.notes')"), 'the annotations entry still repeats its label');
check(has("title: translate('tip.prompts')"), 'the prompts entry still repeats its label');
check(has("title: translate('tip.noteCount', { n: notes.length })"), 'the annotation count badge has no hover text');

// The kind chips carry the rule the review prompt will send for that kind.
check(has('title: translate(REVIEW_GROUP_PROMPTS[entry.id])'), 'the kind chips do not explain what the model will be asked');
check(has("comment: 'note.review.group.comment'"), 'the comment kind lost its rule sentence');

// The generated prompt carries the rules; the tab shows them through the prompt itself.
const introTips = source.split("translate('note.review.intro')").length - 1;
check(introTips === 1, `the generated prompt no longer explains its own rules (${introTips} use(s))`);
check(has("'aria-label': translate('note.review.route')"), 'the per-row routing choice has no label');

// Insert-into-the-field wears a return arrow: the arrow-to-ground it replaced
// reads as a download at the 14px a row action draws.
check(has("h('path', { d: 'M20 4v7a4 4 0 0 1-4 4H4' })"), 'the insert action lost its return arrow');
check(!has("M12 4v11M7 10l5 5 5-5M5 20h14"), 'the insert action still draws the download glyph');

// Add-to-the-send-queue wears an arrow into a stack of rows: the lone plus
// shared its outline with New, so the two actions looked the same.
check(has("h(RowActionIcon, { key: 'queue', name: 'queue', label: translate('row.select')"),
  'the queue action stopped using the queue glyph');
check(!has("h(RowActionIcon, { key: 'queue', name: 'plus', label: translate('row.select')"),
  'the queue action still draws the plain plus');
check(has("'row.select': '加入待发送队列'"), 'the queue tooltip names the send queue it feeds');

for (const failure of failures) console.error('[fail]', failure);
console.log(failures.length === 0
  ? '[ok] the trigger and the annotation surfaces carry hover text that explains their effect'
  : `[fail] ${failures.length} check(s)`);
if (failures.length > 0) process.exitCode = 1;
