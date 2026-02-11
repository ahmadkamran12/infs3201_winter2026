const storage = require('./persistence')

async function findEmployee(empId) {
    let employees = await storage.getAllEmployees()
    for (let e of employees) {
        if (e.employeeId === empId) return e
    }
    return undefined
}

async function findShift(shiftId) {
    let shifts = await storage.getAllShifts()
    for (let s of shifts) {
        if (s.shiftId === shiftId) return s
    }
    return undefined
}

async function findAssignment(empId, shiftId) {
    let assignments = await storage.getAllAssignments()
    for (let a of assignments) {
        if (a.employeeId === empId && a.shiftId === shiftId) return a
    }
    return undefined
}

/**
 * Convert HH:MM time string to decimal hours
 */
function timeToHours(t) {
    let parts = t.split(':')
    let h = Number(parts[0])
    let m = Number(parts[1])
    return h + m / 60
}

/**
 * Compute duration between two times in hours
 */
function computeShiftDuration(startTime, endTime) {
    return timeToHours(endTime) - timeToHours(startTime)
}

/**
 * Calculate total hours employee already works on a given date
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

async function assignShift(empId, shiftId) {
    let emp = await findEmployee(empId)
    if (!emp) return "Employee does not exist"

    let shift = await findShift(shiftId)
    if (!shift) return "Shift does not exist"

    let existing = await findAssignment(empId, shiftId)
    if (existing) return "Employee already assigned to shift"

    // 🔴 NEW SCHEDULE LIMITATION RULE
    let config = await storage.getConfig()
    let maxHours = config.maxDailyHours

    let hoursAlready = await getTotalHoursForDate(empId, shift.date)
    let newShiftHours = computeShiftDuration(shift.startTime, shift.endTime)

    if (hoursAlready + newShiftHours > maxHours) {
        return `Cannot assign shift. Daily limit of ${maxHours} hours exceeded.`
    }

    let assignments = await storage.getAllAssignments()
    assignments.push({ employeeId: empId, shiftId })
    await storage.saveAssignments(assignments)

    return "Ok"
}

module.exports = {
    findEmployee,
    findShift,
    assignShift
}
