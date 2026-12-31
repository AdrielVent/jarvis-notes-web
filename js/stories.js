// Extractive draft only. Keep the quote separate from the user's answer.
export const parts = ["Situation", "Task", "Action", "Result"];
const limits = [2, 1, 3, 2];

export function source(note) {
  return note.editedText ?? (note.transcript || note.manualNotes || "");
}

export function sourceDigest(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
export function stale(note, notes = [note]) {
  if (!note.story) return false;
  if (note.story.sources?.length) {
    return note.story.sources.some(ref => {
      const current = notes.find(item => item.id === ref.id);
      return !current || sourceDigest(source(current)) !== ref.digest || (current.textRevision ?? 0) !== ref.revision;
    });
  }
  return note.story.revision !== (note.textRevision ?? 0);
}

function classify(sentence) {
  if (/\b(will|going to|tomorrow|next step|plan to|might|could|would|hope to|not|never)\b|n't\b|\?$/i.test(sentence)) return -1;
  if (/\b(my task|my role|I (needed to|had to|was asked|was responsible))\b/i.test(sentence)) return 1;
  if (/\b(as a result|the result|reduced|improved|increased|decreased|saved|passed)\b/i.test(sentence)) return 3;
  if (/\b(I |we |^)(built|led|tested|ran|fixed|designed|changed|wrote|created|organized|measured|checked|updated|reviewed|coordinated|compared)\b/i.test(sentence)) return 2;
  if (/\b(during|deadline|we were|the team|the project|the situation|this was)\b/i.test(sentence)) return 0;
  return -1;
}

export function buildStory(input) {
  const notes = Array.isArray(input) ? input : [input];
  if (notes.length < 1 || notes.length > 3 || new Set(notes.map(n => n.id)).size !== notes.length) {
    throw new Error("Choose one to three distinct notes.");
  }
  const sourceKind = n => n.editedText != null ? "Edited note" : n.transcript ? "Original transcript" : "Manual notes";
  const chronological = [...notes].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const quotes = parts.map(() => []), evidence = parts.map(() => []);
  for (const note of chronological) {
    for (const sentence of source(note).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean)) {
      const i = classify(sentence);
      if (i >= 0 && quotes[i].length < limits[i]) {
        quotes[i].push(sentence);
        evidence[i].push({ noteId: note.id, noteTitle: note.title ?? "Untitled note", origin: sourceKind(note), quote: sentence });
      }
    }
  }
  const primary = notes[0];
  return {
    revision: primary.textRevision ?? 0,
    origin: notes.length === 1 ? sourceKind(primary) : `${notes.length} source notes`,
    sources: notes.map(n => ({ id: n.id, title: n.title ?? "Untitled note", origin: sourceKind(n), revision: n.textRevision ?? 0, digest: sourceDigest(source(n)) })),
    quotes, evidence, answers: quotes.map(q => q.join(" ")),
  };
}
export function storyLabel(note, notes = [note]) {
  return "Local STAR draft · " + note.story.origin + (stale(note, notes) ? " · Source changed or missing — review evidence" : "");
}
