const { MongoClient: MongoDB } = require('mongodb');
const fs = require('fs/promises'); // For reading config.json

const URL = 'mongodb://localhost:27017';
const DB_NAME = 'infs3201_winter2026';

// Create the client once
const client = new MongoDB(URL);
let db;

async function getDB() {
    if (!db) {
        await client.connect();
        db = client.db(DB_NAME);
    }
    return db;
}

/* ===================== EMPLOYEES ===================== */

async function getAllEmployees() {
    let database = await getDB();
    return await database.collection('employees').find({}).toArray();
}

// Added for the Edit Feature in Assignment 3
async function updateEmployee(empId, name, phone) {
    let database = await getDB();
    await database.collection('employees').updateOne(
        { employeeId: empId },
        { $set: { name: name, phone: phone } }
    );
}

async function getEmployeeById(empId) {
    let database = await getDB();
    return await database.collection('employees').findOne({ employeeId: empId });
}

/* ===================== SHIFTS ===================== */

async function getAllShifts() {
    let database = await getDB();
    return await database.collection('shifts').find({}).toArray();
}

/* ===================== ASSIGNMENTS ===================== */

async function getAllAssignments() {
    let database = await getDB();
    return await database.collection('assignments').find({}).toArray();
}

/* ===================== CONFIG ===================== */

async function getConfig() {
    // If your instructor wants config in DB, keep your version.
    // If they want it from the file, use this:
    const raw = await fs.readFile('config.json', 'utf8');
    return JSON.parse(raw);
}

module.exports = {
    getAllEmployees,
    getEmployeeById,
    updateEmployee,
    getAllShifts,
    getAllAssignments,
    getConfig
};
