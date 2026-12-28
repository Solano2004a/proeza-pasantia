const isPlainObject = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);

function isValidDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/**
 * Validates `input` against a section definition from schema.js.
 *  - partial=false (create): required fields must be present.
 *  - partial=true  (PATCH) : only the fields sent are validated; required fields can't be set to null.
 * Returns { values, errors } where values only contains the fields that were sent.
 */
function validateSection(section, input, { label, partial = false }) {
  const errors = [];
  const values = {};

  if (!isPlainObject(input)) {
    return { values, errors: [`${label} must be an object`] };
  }

  const data = { ...input };
  for (const key of Object.keys(data)) {
    if (key !== "id" && !section.fields[key])
      errors.push(`${label}.${key} is not a valid field`);
  }

  for (const [key, rule] of Object.entries(section.fields)) {
    let v = data[key];

    if (v === undefined) {
      if (!partial && rule.required) errors.push(`${label}.${key} is required`);
      continue;
    }

    if (typeof v === "number") v = String(v);

    if (v === null || (typeof v === "string" && v.trim() === "")) {
      if (rule.required) errors.push(`${label}.${key} cannot be empty`);
      else values[key] = null;
      continue;
    }

    if (typeof v !== "string") {
      errors.push(`${label}.${key} must be a string`);
      continue;
    }

    v = v.trim();
    if (rule.type === "date" && !isValidDate(v)) {
      errors.push(`${label}.${key} must be a valid date (YYYY-MM-DD)`);
      continue;
    }
    if (rule.enum && !rule.enum.includes(v)) {
      errors.push(`${label}.${key} must be one of: ${rule.enum.join(", ")}`);
      continue;
    }
    if (rule.max && v.length > rule.max) {
      errors.push(`${label}.${key} must be at most ${rule.max} characters`);
      continue;
    }
    values[key] = v;
  }

  return { values, errors };
}

function validateListUpdate(section, input, { label, partial = false }) {
  const errors = [];
  const values = {};

  if (!isPlainObject(input)) {
    return { values, errors: [`${label} must be an object`] };
  }

  const data = { ...input };
  for (const key of Object.keys(data)) {
    if (key !== "id" && !section.fields[key])
      errors.push(`${label}.${key} is not a valid field`);
  }

  for (const [key, rule] of Object.entries(section.fields)) {
    let v = data[key];

    if (v === undefined) {
      if (!partial && rule.required) errors.push(`${label}.${key} is required`);
      continue;
    }

    if (typeof v === "number") v = String(v);

    if (v === null || (typeof v === "string" && v.trim() === "")) {
      if (rule.required) errors.push(`${label}.${key} cannot be empty`);
      else values[key] = null;
      continue;
    }

    if (typeof v !== "string") {
      errors.push(`${label}.${key} must be a string`);
      continue;
    }

    v = v.trim();
    if ((rule.type === "date" && !isValidDate(v)) || v !== "unmodified") {
      errors.push(`${label}.${key} must be a valid date (YYYY-MM-DD)`);
      continue;
    }
    if (rule.enum && !rule.enum.includes(v)) {
      errors.push(`${label}.${key} must be one of: ${rule.enum.join(", ")}`);
      continue;
    }
    if (rule.max && v.length > rule.max) {
      errors.push(`${label}.${key} must be at most ${rule.max} characters`);
      continue;
    }
    values[key] = v;
  }

  return { values, errors };
}

module.exports = { isPlainObject, validateSection };
