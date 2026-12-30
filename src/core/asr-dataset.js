const REQUIRED_REVIEW_FIELDS = ["referenceVerified", "reviewerRole", "consentRecorded"];

export function validateAsrDatasetEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== "object") return { valid: false, errors: ["Entry must be an object"] };
  if (typeof entry.id !== "string" || !/^[a-z0-9][a-z0-9_-]{2,63}$/i.test(entry.id)) errors.push("id must be a non-identifying dataset key");
  if (typeof entry.referenceText !== "string" || !entry.referenceText.trim()) errors.push("referenceText is required");
  if (typeof entry.hypothesisText !== "string" || !entry.hypothesisText.trim()) errors.push("hypothesisText is required");
  if (!entry.condition || typeof entry.condition !== "object") errors.push("condition metadata is required");
  else {
    if (!["quiet", "moderate-noise", "noisy"].includes(entry.condition.noise)) errors.push("condition.noise is invalid");
    if (!["slow", "normal", "fast"].includes(entry.condition.pace)) errors.push("condition.pace is invalid");
    if (typeof entry.condition.microphone !== "string" || !entry.condition.microphone.trim()) errors.push("condition.microphone is required");
  }
  if (!entry.review || typeof entry.review !== "object") errors.push("review metadata is required");
  else {
    if (entry.review.referenceVerified !== true) errors.push("reference transcript must be human-verified");
    if (typeof entry.review.reviewerRole !== "string" || !entry.review.reviewerRole.trim()) errors.push("reviewerRole is required");
    if (entry.review.consentRecorded !== true) errors.push("recording consent must be recorded");
  }
  if (entry.audioPath !== undefined) {
    if (typeof entry.audioPath !== "string" || !entry.audioPath.startsWith("private-dataset/")) {
      errors.push("audioPath must be a private dataset path");
    }
  }
  if (entry.reciterName !== undefined || entry.phoneNumber !== undefined || entry.email !== undefined) {
    errors.push("personal identifying fields are not allowed in dataset entries");
  }
  return { valid: errors.length === 0, errors };
}

export function validateAsrDataset(entries) {
  if (!Array.isArray(entries)) return { valid: false, errors: ["Dataset must be an array"], checked: 0 };
  const ids = new Set();
  const errors = [];
  entries.forEach((entry, index) => {
    const result = validateAsrDatasetEntry(entry);
    result.errors.forEach(error => errors.push(`Entry ${index + 1}: ${error}`));
    if (entry && typeof entry.id === "string") {
      if (ids.has(entry.id)) errors.push(`Entry ${index + 1}: duplicate id`);
      ids.add(entry.id);
    }
  });
  return { valid: errors.length === 0, errors, checked: entries.length };
}
