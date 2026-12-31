import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStory, stale, source } from "../js/stories.js";
import { filterNotes } from "../js/filters.js";
import { noteToMarkdown } from "../js/format.js";
import { NoteStore } from "../js/store.js";

const original = {
  title: "Test", section: "General", id: "synthetic", status: "ready",
  createdAt: "2026-01-01", type: "Work Log",
  transcript: "During a trial, a clip broke. I had to replace it. I designed a latch. Tomorrow we will report improved performance.",
};

test("quote only supported STAR parts, excluding plans", () => {
  const draft = buildStory(original);
  assert.deepEqual(draft.answers, ["During a trial, a clip broke.", "I had to replace it.", "I designed a latch.", ""]);
  assert.equal(draft.origin, "Original transcript");
  assert.deepEqual(buildStory({ manualNotes: "I tested it. We reduced waste." }).quotes[3], ["We reduced waste."]);
});

test("editing leaves original, saved quotes and user answers independent across reload", () => {
  const data = new Map([["jarvis.notes.v1", JSON.stringify([original])]]);
  const store = new NoteStore({ getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) });
  store.load();
  const story = buildStory(store.get(original.id));
  story.answers[2] = "Reworded action";
  store.update(original.id, { story, tags: ["test"] });
  assert.equal(stale(store.get(original.id)), false);
  store.update(original.id, { editedText: "I built a jig.", textRevision: 1 });
  store.load();
  const note = store.get(original.id);
  assert.equal(source(note), "I built a jig.");
  assert.equal(note.transcript, original.transcript);
  assert.equal(stale(note), true);
  assert.equal(stale({ ...note, story: buildStory(note) }), false);
  for (const query of ["Reworded", "jig", "latch"]) {
    assert.equal(filterNotes(store.notes, { section: "General", query }).length, 1);
  }
  for (const text of ["Evidence: I designed a latch.", "Reworded action", "Source changed", original.transcript]) {
    assert.ok(noteToMarkdown(note).includes(text));
  }
  store.remove(note.id);
  assert.equal(data.get("jarvis.notes.v1"), "[]");
});

test("multi-note drafts preserve evidence source IDs and detect changed sources", () => {
  const a = { id: "a", title: "Start", createdAt: "2026-01-01", transcript: "During testing the frame vibrated." };
  const b = { id: "b", title: "Work", createdAt: "2026-01-02", transcript: "I designed a new bracket." };
  const c = { id: "c", title: "Retest", createdAt: "2026-01-03", transcript: "As a result vibration decreased." };
  const story = buildStory([c,b,a]);
  assert.equal(story.evidence[0][0].noteId, "a");
  assert.equal(story.evidence[2][0].noteId, "b");
  assert.equal(story.evidence[3][0].noteId, "c");
  const primary = { ...c, story };
  assert.equal(stale(primary, [a,b,c]), false);
  assert.equal(stale(primary, [a,c]), true);
  assert.equal(stale(primary, [a,{...b,transcript:"Changed"},c]), true);
  assert.match(noteToMarkdown(primary, [a,b,c]), /note ID: a/);
});
test("legacy STAR drafts remain readable", () => {
  const draft = { ...original, story: { origin:"Original transcript", revision:0, quotes:[["During a trial, a clip broke."],[],[],[]],answers:["During a trial, a clip broke.","","",""] } };
  assert.equal(stale(draft), false);
  assert.equal(stale({...draft,textRevision:1}), true);
});
