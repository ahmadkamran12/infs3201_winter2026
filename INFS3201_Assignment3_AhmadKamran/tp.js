const {
    getAllEmployees,
    getEmployeeById,
    updateEmployee,
    getAllShifts,
    getAllAssignments,
    getConfig
} = require('./persistence');   // change name if yours is different

async function runTest() {
    console.log('EMPLOYEES:');
    console.log(await getAllEmployees());

    console.log('\nEMPLOYEE ID = 1:');
    console.log(await getEmployeeById(1));

    console.log('\nSHIFTS:');
    console.log(await getAllShifts());

    console.log('\nASSIGNMENTS:');
    console.log(await getAllAssignments());

    console.log('\nCONFIG:');
    console.log(await getConfig());
}

runTest();