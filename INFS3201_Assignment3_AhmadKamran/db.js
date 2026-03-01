const { MongoClient } = require("mongodb");


const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);
let db;

/**
 * Connect to MongoDB
 * @returns {Promise<void>}
 */
async function connect() {
  await client.connect();
  db = client.db("infs3201_winter2026");
  console.log("✅ Connected to MongoDB");
}

/**
 * Get all employees
 * @returns {Promise<Array>}
 */
async function getAllEmployees() {
  return await db.collection("employees").find({}).toArray();
}

/**
 * Get one employee by ID
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function getEmployeeById(id) {
  return await db.collection("employees").findOne({ employeeId: id });
}


/**
 * Update one employee
 * @param {string} id
 * @param {string} name
 * @param {string} phone
 */
async function updateEmployee(id, name, phone) {
  await db.collection("employees").updateOne({ employeeId: id }, { $set: { name, phone } });
}


/**
 * Get all shifts for one employee
 * @param {string} employeeId
 * @returns {Promise<Array>}
 */
async function getAssignmentsForEmployee(employeeId) {
  // Get all assignments for this employee
  const assignments = await db.collection("assignments").find({ employeeId }).toArray();
  const shifts = [];

  for (let i = 0; i < assignments.length; i++) {
    const a = assignments[i];

    // Look up the full shift details from the shifts collection
    const shift = await db.collection("shifts").findOne({ shiftId: a.shiftId });
    if (shift) {
      shifts.push(shift);
    }
  }


  for (let i = 0; i < shifts.length; i++) {
    for (let j = 0; j < shifts.length - i - 1; j++) {
      const s1 = shifts[j];
      const s2 = shifts[j + 1];
      
      let shouldSwap = false;
      if (s1.date > s2.date) {
        shouldSwap = true;
      } else if (s1.date === s2.date) {
        if (s1.startTime > s2.startTime) {
          shouldSwap = true;
        }
      }

      if (shouldSwap) {
        const temp = shifts[j];
        shifts[j] = shifts[j + 1];
        shifts[j + 1] = temp;
      }
    }
  }


  return shifts;
}

// 🔹 EXPORT everything properly:
module.exports = {
  connect,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  getAssignmentsForEmployee
};