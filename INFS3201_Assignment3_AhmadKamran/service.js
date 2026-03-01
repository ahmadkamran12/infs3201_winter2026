/**
 * service.js
 * Business logic layer
 */

const db = require("./db");

/**
 * Return all employees (for landing page)
 * @returns {Promise<Array<Object>>}
 */
async function listEmployees() {
  return await db.getAllEmployees();
}

/**
 * For an employee id, return { employee, shifts }.
 * Shifts will be an array of objects with fields:
 *   date, startTime, endTime, highlight (string|null)
 *
 * The highlight is set to "yellow" when startTime < "12:00"
 *
 * @param {string} id
 * @returns {Promise<{employee:Object|null, shifts:Array}>}
 */
async function getEmployeeDetails(id) {
  const employee = await db.getEmployeeById(id);

  // If no employee found, return with empty shifts
  if (!employee) {
    return { employee: null, shifts: [] };
  }

  const assignments = await db.getAssignmentsForEmployee(id);

  // Build shifts array without using array prototype callback methods
  const shifts = [];
  for (let i = 0; i < assignments.length; i++) {
    const a = assignments[i];

    // a.date expected as ISO string or 'YYYY-MM-DD' - render as-is
    const start = a.startTime || "";
    let highlight = null;

    // If startTime is before 12:00 (handle HH:MM format)
    if (typeof start === "string") {
      // Normalize to hh:mm
      // Ensure we have at least 'H:MM' or 'HH:MM'
      const parts = start.split(":");
      if (parts.length >= 2) {
        const hour = parseInt(parts[0], 10);
        // If hour is number and less than 12 -> highlight
        if (!isNaN(hour) && hour < 12) {
          highlight = "yellow";
        }
      }
    }

    shifts.push({
      date: a.date,
      startTime: start,
      endTime: a.endTime || "",
      highlight: highlight
    });
  }

  return { employee, shifts };
}

/**
 * Validate name and phone server-side.
 * Name must be non-empty after trimming.
 * Phone must match 4 digits, dash, 4 digits (e.g. 0123-4567).
 * @param {string} name
 * @param {string} phone
 * @returns {{ok:boolean, message?:string, name?:string, phone?:string}}
 */
function validateEmployeeForm(name, phone) {
  const trimmedName = (name || "").trim();
  const trimmedPhone = (phone || "").trim();

  if (trimmedName.length === 0) {
    return { ok: false, message: "Name must not be empty" };
  }

  if (!/^\d{4}-\d{4}$/.test(trimmedPhone)) {
    return { ok: false, message: "Phone must be 4 digits, a dash, then 4 digits" };
  }

  return { ok: true, name: trimmedName, phone: trimmedPhone };
}

module.exports = {
  listEmployees,
  getEmployeeDetails,
  validateEmployeeForm
};