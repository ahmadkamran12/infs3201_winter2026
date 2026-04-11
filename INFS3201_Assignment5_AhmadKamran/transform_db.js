/**
 * transform_db.js
 * One-time transformation program to convert Assignment 3 data to Assignment 4 schema.
 */

const { MongoClient, ObjectId } = require("mongodb");

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

async function transform() {
  try {
    await client.connect();
    const db = client.db("infs3201_winter2026");
    console.log("✅ Connected to MongoDB for transformation");

    const employeesColl = db.collection("employees");
    const shiftsColl = db.collection("shifts");
    const assignmentsColl = db.collection("assignments");

    // Step 1 - Create Empty Employees Array in each shift
    console.log("Step 1: Adding empty employees array to all shifts...");
    await shiftsColl.updateMany({}, { $set: { employees: [] } });

    // Step 2 - Embed Employees in Shifts
    console.log("Step 2: Embedding employee ObjectIds into shifts...");
    const allAssignments = await assignmentsColl.find({}).toArray();
    
    for (let i = 0; i < allAssignments.length; i++) {
      const assignment = allAssignments[i];
      const empId = assignment.employeeId;
      const sId = assignment.shiftId;

      // Find the employee's _id
      const employee = await employeesColl.findOne({ employeeId: empId });
      if (employee) {
        // Add the employee's _id to the shift's employees array
        await shiftsColl.updateOne(
          { shiftId: sId },
          { $addToSet: { employees: employee._id } }
        );
      }
    }

    // Step 3 - Remove Unnecessary Items
    console.log("Step 3: Removing old ID fields and assignments collection...");
    
    // 1. Remove employeeId from employees collection
    await employeesColl.updateMany({}, { $unset: { employeeId: "" } });
    
    // 2. Remove shiftId from shifts collection
    await shiftsColl.updateMany({}, { $unset: { shiftId: "" } });
    
    // 3. Remove assignments collection
    await assignmentsColl.drop();

    console.log("✅ Transformation complete!");
  } catch (err) {
    console.error("❌ Error during transformation:", err);
  } finally {
    await client.close();
  }
}

transform();
