const { MongoClient, ObjectId } = require("mongodb");

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);
let db;

async function connect() {
  await client.connect();
  db = client.db("infs3201_winter2026");
  console.log("✅ Connected to MongoDB");
}

async function getAllEmployees() {
  return await db.collection("employees").find({}).toArray();
}

async function getEmployeeById(id) {
  try {
    return await db.collection("employees").findOne({ _id: new ObjectId(id) });
  } catch (err) {
    return null;
  }
}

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

/**
 * FIXED NAME + LOGIC
 */
async function getShiftsByEmployeeId(employeeId) {
  try {
    const empObjectId = new ObjectId(employeeId);

    const shifts = await db.collection("shifts").find({
      employees: empObjectId
    }).toArray();

    // Bubble sort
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
    console.error("Error getting shifts:", err);
    return [];
  }
}

async function verifyUser(username, hashedPassword) {
  return await db
    .collection("users")
    .findOne({ username: username, password: hashedPassword });
}

async function logAccess(entry) {
  await db.collection("security_log").insertOne(entry);
}

module.exports = {
  connect,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  getShiftsByEmployeeId,
  verifyUser,
  logAccess
};