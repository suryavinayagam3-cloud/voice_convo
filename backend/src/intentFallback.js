/**
 * Deterministic multilingual (English, Tamil, Tanglish) intent extractor.
 * Used as a zero-RAM fallback when local Qwen3-1.7B / Ollama is unavailable.
 */
export function extractIntentFallback(text = "", language = "en") {
  const lower = text.toLowerCase().trim();

  // Escalation
  if (/(human|receptionist|agent|person|staff|உதவி|மனிதர்|யாராவது)/.test(lower)) {
    return {
      intent: "ESCALATE",
      confirmed: false,
      reply:
        language === "ta"
          ? "உங்களை மனித வரவேற்பாளரிடம் இணைக்கிறேன்."
          : "Connecting you to a human receptionist now.",
    };
  }

  // Cancel
  if (/(cancel|drop|remove|ரத்து|வேண்டாம்|vendam|cancel pannu)/.test(lower)) {
    const dateMatch = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    const timeMatch = lower.match(/\b(\d{1,2}:\d{2})\b/);
    return {
      intent: "CANCEL",
      appointment_date: dateMatch ? dateMatch[1] : null,
      appointment_time: timeMatch ? timeMatch[1].padStart(5, "0") : null,
      confirmed: false,
      reason: text,
      reply:
        language === "ta"
          ? "உங்கள் சந்திப்பை ரத்து செய்ய விரும்புகிறீர்களா? தயவுசெய்து உறுதிப்படுத்தவும்."
          : "Would you like me to cancel your appointment? Please confirm.",
    };
  }

  // Reschedule
  if (/(reschedule|postpone|move|change date|change time|மாற்ற|தேதி|நேரம்|maathu|date mathu|time mathu)/.test(lower)) {
    const dateMatch = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    const timeMatch = lower.match(/\b(\d{1,2}:\d{2})\b/);
    return {
      intent: "RESCHEDULE",
      appointment_date: dateMatch ? dateMatch[1] : null,
      appointment_time: timeMatch ? timeMatch[1].padStart(5, "0") : null,
      confirmed: false,
      reply:
        language === "ta"
          ? "சந்திப்பை வேறு தேதி அல்லது நேரத்திற்கு மாற்ற விரும்புகிறீர்களா? விவரங்களை சரிபார்த்து உறுதிப்படுத்தவும்."
          : "I can help reschedule your appointment. Please review the new date/time and confirm.",
    };
  }

  // Alter details
  if (/(alter|update|modify|doctor|department|telehealth|in-person|டாக்டர்|மருத்துவர்|பிரிவு|doctor mathu)/.test(lower)) {
    let appointment_type = null;
    if (/telehealth|video|online/.test(lower)) appointment_type = "telehealth";
    if (/in-person|clinic|hospital/.test(lower)) appointment_type = "in-person";
    if (/follow-up|followup/.test(lower)) appointment_type = "follow-up";

    return {
      intent: "ALTER",
      appointment_type,
      confirmed: false,
      reply:
        language === "ta"
          ? "உங்கள் சந்திப்பு விவரங்களை மாற்ற விரும்புகிறீர்களா? தயவுசெய்து உறுதிப்படுத்தவும்."
          : "I can update your appointment details. Please review and confirm the changes.",
    };
  }

  // Confirm
  if (/(confirm|yes|ok|okay|sure|உறுதி|சரி|ஆமாம்|aama|seri|confirm pannu)/.test(lower)) {
    return {
      intent: "CONFIRM",
      confirmed: false, // Never auto-execute without explicit UI/voice confirmation step
      reply:
        language === "ta"
          ? "உங்கள் சந்திப்பை உறுதிப்படுத்த விரும்புகிறீர்களா? தயவுசெய்து உறுதிப்படுத்தவும்."
          : "Would you like me to confirm your upcoming appointment? Please confirm.",
    };
  }

  return {
    intent: "UNKNOWN",
    confirmed: false,
    reply:
      language === "ta"
        ? "மன்னிக்கவும், புரியவில்லை. உறுதிப்படுத்த, ரத்து செய்ய, அல்லது மாற்ற விரும்புகிறீர்களா?"
        : "I didn't quite catch that. Would you like to confirm, cancel, reschedule, or alter your appointment?",
  };
}
