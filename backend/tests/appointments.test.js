import test from "node:test";
import assert from "node:assert/strict";
import { extractIntentFallback } from "../src/intentFallback.js";

test("extractIntentFallback detects English, Tamil, and Tanglish intents", () => {
  const enConfirm = extractIntentFallback("Yes please confirm my appointment", "en");
  assert.equal(enConfirm.intent, "CONFIRM");
  assert.equal(enConfirm.confirmed, false);

  const taCancel = extractIntentFallback("என் சந்திப்பை ரத்து செய்யவும்", "ta");
  assert.equal(taCancel.intent, "CANCEL");

  const tanglishResched = extractIntentFallback("date mathu 2026-12-20 14:00", "tanglish");
  assert.equal(tanglishResched.intent, "RESCHEDULE");
  assert.equal(tanglishResched.appointment_date, "2026-12-20");
  assert.equal(tanglishResched.appointment_time, "14:00");

  const escalate = extractIntentFallback("Connect me to a human receptionist", "en");
  assert.equal(escalate.intent, "ESCALATE");
});
