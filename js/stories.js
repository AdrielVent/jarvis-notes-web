// Extractive draft only. Keep the quote separate from the user's answer.
export const parts = ["Situation", "Task", "Action", "Result"];
const limits = [2, 1, 3, 2];

export function source(note) {
  return note.editedText ?? (note.transcript || note.manualNotes || "");
}

export function stale(note) {
  return Boolean(note.story && note.story.revision !== (note.textRevision ?? 0));
}

function classify(sentence) {
  if (/\b(will|going to|tomorrow|next step|plan to|might|could|would|hope to|not|never)\b|n't\b|\?$/i.test(sentence)) return -1;
  if (/\b(my task|my role|I (needed to|had to|was asked|was responsible))\b/i.test(sentence)) return 1;
  if (/\b(as a result|the result|reduced|improved|increased|decreased|saved|passed)\b/i.test(sentence)) return 3;
  if (/\b(I |we |^)(built|led|tested|ran|fixed|designed|changed|wrote|created|organized|measured|checked|updated|reviewed|coordinated|compared)\b/i.test(sentence)) return 2;
  if (/\b(during|deadline|we were|the team|the project|the situation|this was)\b/i.test(sentence)) return 0;
  return -1;
}

export function buildStory(note) {
  const quotes = parts.map(() => []);
  for (const sentence of source(note).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim())) {
    const i = classify(sentence);
    if (i >= 0 && quotes[i].length < limits[i]) quotes[i].push(sentence);
  }
  return {
    revision: note.textRevision ?? 0,
    origin: note.editedText != null ? "Edited note" : note.transcript ? "Original transcript" : "Manual notes",
    quotes,
    answers: quotes.map(group => group.join(" ")),
  };
}

export function storyLabel(note) {
  return "Local STAR draft · " + note.story.origin + (stale(note) ? " · Source changed — review evidence" : "");
}
