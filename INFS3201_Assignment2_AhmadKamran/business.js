const storage = require('./persistence')

/**
 * Find an employee by ID
 * @param {string} empId
 * @returns {{employeeId:string, name:string, phone:string}|undefined}
 */
async function findEmployee(empId) {
    let employees = await storage.getAllEmployees()

    for (let e of employees) {
        if (e.employeeId === empId) {
            return e
        }
    }

    return undefined
}

/**
 * Find a shift by ID
 * @param {string} shiftId
 * @returns {{shiftId:string, date:string, startTime:string, endTime:string}|undefined}
 */
async function findShift(shiftId) {
    let shifts = await storage.getAllShifts()

    for (let s of shifts) {
        if (s.shiftId === shiftId) {
            return s
        }
    }

    return undefined
}

/**
 * Find an assignment record
 * @param {string} empId
 * @param {string} shiftId
 * @returns {{employeeId:string, shiftId:string}|undefined}
 */
async function findAssignment(empId, shiftId) {
    let assignments = await storage.getAllAssignments()

    for (let a of assignments) {
        if (a.employeeId === empId && a.shiftId === shiftId) {
            return a
        }
    }

    return undefined
}

/**
 * Computes the duration of a shift in hours.
 *
 * This function was generated using an LLM.
 * LLM Used: ChatGPT
 * Prompt Used:
 * "Write a JavaScript function computeShiftDuration(startTime, endTime)
 * that takes two time strings in HH:MM format and returns the difference
 * in hours as a decimal number."
 *
 * @param {string} startTime - Shift start time in HH:MM format
 * @param {string} endTime - Shift end time in HH:MM format
 * @returns {number} Duration of the shift in hours
 */
function computeShiftDuration(startTime, endTime) {
    let startParts = startTime.split(':')
    let endParts = endTime.split(':')

    let startHours = Number(startParts[0]) + Number(startParts[1]) / 60
    let endHours = Number(endParts[0]) + Number(endParts[1]) / 60

    return endHours - startHours
}

/**
 * Calculate total hours an employee is scheduled for on a specific date
 * @param {string} empId
 * @param {string} date
 * @returns {number}
 */
async function getTotalHoursForDate(empId, date) {
    let assignments = await storage.getAllAssignments()
    let shifts = await storage.getAllShifts()

    let total = 0

    for (let a of assignments) {
        if (a.employeeId === empId) {
            for (let s of shifts) {
                if (s.shiftId === a.shiftId && s.date === date) {
                    total += computeShiftDuration(s.startTime, s.endTime)
                }
            }
        }
    }

    return total
}

/**
 * Assign a shift to an employee while enforcing business rules
 * @param {string} empId
 * @param {string} shiftId
 * @returns {string}
 */
async function assignShift(empId, shiftId) {

    let employee = await findEmployee(empId)
    if (!employee) {
        return "Employee does not exist"
    }

    let shift = await findShift(shiftId)
    if (!shift) {
        return "Shift does not exist"
    }

    let existing = await findAssignment(empId, shiftId)
    if (existing) {
        return "Employee already assigned to shift"
    }

    // 🔴 Schedule Limitation Rule
    let config = await storage.getConfig()
    let maxHours = config.maxDailyHours

    let hoursAlready = await getTotalHoursForDate(empId, shift.date)
    let newShiftHours = computeShiftDuration(shift.startTime, shift.endTime)

    if (hoursAlready + newShiftHours > maxHours) {
        return `Cannot assign shift. Daily limit of ${maxHours} hours exceeded.`
    }

    let assignments = await storage.getAllAssignments()
    assignments.push({ employeeId: empId, shiftId: shiftId })

    await storage.saveAssignments(assignments)

    return "Ok"
}

module.exports = {
    findEmployee,
    findShift,
    assignShift,
    computeShiftDuration
}
