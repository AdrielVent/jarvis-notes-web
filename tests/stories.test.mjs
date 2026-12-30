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
