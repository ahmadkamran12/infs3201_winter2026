const { MongoClient, ObjectId } = require("mongodb");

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
  try {
    return await db.collection("employees").findOne({ _id: new ObjectId(id) });
  } catch (err) {
    return null;
  }
}

/**
 * Update one employee
 * @param {string} id
 * @param {string} name
 * @param {string} phone
 */
async function updateEmployee(id, name, phone) {
  try {
    await db.collection("employees").updateOne(
      { _id: new ObjectId(id) },
      { $set: { name, phone } }
    );
  } catch (err) {
    console.error("Error updating employee:", err);
  }
}
async function updateUser(username, update) {
  return await db.collection("users").updateOne(
    { username: username },
    { $set: update }
  );
}

async function incrementLoginAttempts(username) {
  return await db.collection("users").updateOne(
    { username: username },
    { $inc: { loginAttempts: 1 } }
  );
}


/**
 * Get all shifts for one employee
 * @param {string} employeeId
 * @returns {Promise<Array>}
 */
async function getAssignmentsForEmployee(employeeId) {
  try {
    const empObjectId = new ObjectId(employeeId);
    // Find shifts where the employees array contains this employee's ObjectId
    const shifts = await db.collection("shifts").find({
      employees: empObjectId
    }).toArray();

    // Bubble sort shifts by date and startTime (prohibited methods: map, filter, reduce, etc.)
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
  } catch (err) {
    console.error("Error getting assignments:", err);
    return [];
  }
}

/**
 * Verify user credentials
 * @param {string} username
 * @param {string} hashedPassword
 * @returns {Promise<Object|null>}
 */
async function verifyUser(username, hashedPassword) {
  return await db.collection("users").findOne({ username, password: hashedPassword });
}


async function addEmployeeDocument(id, doc) {
  try {
    await db.collection("employees").updateOne(
      { _id: new ObjectId(id) },
      { $push: { documents: doc } }
    );
  } catch (err) {
    console.error("Error adding document:", err);
  }
}


/**
 * Log access to security_log collection
 * @param {Object} entry
 */
async function logAccess(entry) {
  await db.collection("security_log").insertOne(entry);
}

module.exports = {
  connect,
  updateUser,
incrementLoginAttempts,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  getAssignmentsForEmployee,
  addEmployeeDocument,
  verifyUser,
  logAccess
};