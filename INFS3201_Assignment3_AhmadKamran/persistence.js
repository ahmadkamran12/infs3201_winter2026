const fs = require('fs/promises')

async function readJSON(filename) {
    let raw = await fs.readFile(filename, 'utf8')
    return JSON.parse(raw)
}

async function writeJSON(filename, data) {
    await fs.writeFile(filename, JSON.stringify(data, null, 4))
}

async function getAllEmployees() {
    return await readJSON('employees.json')
}

async function getAllShifts() {
    return await readJSON('shifts.json')
}

async function getAllAssignments() {
    return await readJSON('assignments.json')
}

async function saveAssignments(list) {
    await writeJSON('assignments.json', list)
}

async function saveEmployees(list) {
    await writeJSON('employees.json', list)
}

/**
 * Get system configuration values
 * @returns {{maxDailyHours:number}}
 */
async function getConfig() {
    return await readJSON('config.json')
}

module.exports = {
    getAllEmployees,
    getAllShifts,
    getAllAssignments,
    saveAssignments,
    saveEmployees,
    getConfig
}
