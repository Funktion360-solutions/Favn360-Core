import test from "node:test";
import assert from "node:assert/strict";
import { groupMeetings, appendMeetingTemplate, meetingTemplates, validMeetingNotes, meetingId } from "../lib/meeting-center.ts";

test("groups planned meetings by actual end time and preserves completed and cancelled appointments", () => {
  const events = [
    { id: "past", event_type: "meeting", status: "planned", start_time: "2026-12-01T10:00:00Z", end_time: "2026-12-01T11:00:00Z" },
    { id: "ongoing", event_type: "meeting", status: "planned", start_time: "2026-12-09T10:00:00Z", end_time: "2026-12-09T12:00:00Z" },
    { id: "future", event_type: "meeting", status: "planned", start_time: "2026-12-10T10:00:00Z", end_time: "2026-12-10T11:00:00Z" },
    { id: "cancelled", event_type: "meeting", status: "cancelled", start_time: "2026-12-11T10:00:00Z", end_time: "2026-12-11T11:00:00Z" },
    { id: "practice", event_type: "practice", status: "planned", start_time: "2026-12-12T10:00:00Z", end_time: "2026-12-12T11:00:00Z" }
  ];
  const result = groupMeetings(events, Date.parse("2026-12-09T11:00:00Z"));
  assert.deepEqual(result.upcoming.map(event => event.id), ["ongoing", "future"]);
  assert.deepEqual(result.previous.map(event => event.id), ["cancelled", "past"]);
});

test("templates append without replacing existing meeting text", () => {
  assert.equal(appendMeetingTemplate("Min aftale", meetingTemplates[0].text), "Min aftale\n\n" + meetingTemplates[0].text);
  assert.equal(appendMeetingTemplate("", "Noter:"), "Noter:");
});

test("note and identifier validation reject invalid inputs", () => {
  assert.equal(validMeetingNotes(""), true);
  assert.equal(validMeetingNotes("x".repeat(16000)), true);
  assert.equal(validMeetingNotes("x".repeat(16001)), false);
  assert.equal(validMeetingNotes(null), false);
  assert.equal(meetingId("12345678-1234-1234-1234-123456789abc"), true);
  assert.equal(meetingId("../another"), false);
});
