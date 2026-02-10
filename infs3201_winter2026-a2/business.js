const storage = require('./storage')

async function findEmployee(empId) {
    let employees = await storage.getAllEmployees()
    for (let e of employees) {
        if (e.employeeId === empId) {
            return e
        }
    }
    return undefined
}

async function findShift(shiftId) {
    let shifts = await storage.getAllShifts()
    for (let s of shifts) {
        if (s.shiftId === shiftId) {
            return s
        }
    }
    return undefined
}

async function findAssignment(empId, shiftId) {
    let assignments = await storage.getAllAssignments()
    for (let a of assignments) {
        if (a.employeeId === empId && a.shiftId === shiftId) {
            return a
        }
    }
    return undefined
}

async function getEmployeeShifts(empId) {
    let assignments = await storage.getAllAssignments()
    let shifts = await storage.getAllShifts()

    let result = []

    for (let a of assignments) {
        if (a.employeeId === empId) {
            for (let s of shifts) {
                if (s.shiftId === a.shiftId) {
                    result.push(s)
                }
            }
        }
    }

    return result
}

async function addEmployee(name, phone) {
    let employees = await storage.getAllEmployees()

    let maxId = 0
    for (let e of employees) {
        let num = Number(e.employeeId.slice(1))
        if (num > maxId) maxId = num
    }

    let newEmp = {
        employeeId: `E${String(maxId + 1).padStart(3, '0')}`,
        name,
        phone
    }

    employees.push(newEmp)
    await storage.saveEmployees(employees)
}

async function assignShift(empId, shiftId) {
    let emp = await findEmployee(empId)
    if (!emp) return "Employee does not exist"

    let shift = await findShift(shiftId)
    if (!shift) return "Shift does not exist"

    let existing = await findAssignment(empId, shiftId)
    if (existing) return "Employee already assigned to shift"

    let assignments = await storage.getAllAssignments()
    assignments.push({ employeeId: empId, shiftId })
    await storage.saveAssignments(assignments)

    return "Ok"
}

module.exports = {
    findEmployee,
    findShift,
    getEmployeeShifts,
    addEmployee,
    assignShift
}
