const prompt = require('prompt-sync')();
require('dotenv').config();
const business = require('./business');
const persistence = require('./persistence');

/**
 * Display the employee list in a nicely formatted table.
 */
async function displayEmployees() {
    let employees = await persistence.getAllEmployees();

    console.log('\nEmployee ID  Name                Phone');
    console.log('-----------  ------------------- ---------');

    for (let emp of employees) {
        console.log(`${emp.employeeId.padEnd(13)}${emp.name.padEnd(20)}${emp.phone}`);
    }
}

/**
 * The UI function for adding a new employee.
 */
async function addNewEmployee() {
    let name = prompt('Enter employee name: ');
    let phone = prompt('Enter phone number: ');
    // Note: The user's business.js didn't have addEmployee, 
    // but the requirement is to have a working system.
    // I will add the logic here or ensure it works with persistence.
    const employees = await persistence.getAllEmployees();
    let maxId = 0;
    for (let e of employees) {
        let eid = Number(e.employeeId.slice(1));
        if (eid > maxId) maxId = eid;
    }
    const newEmp = {
        employeeId: `E${String(maxId + 1).padStart(3, '0')}`,
        name: name,
        phone: phone
    };
    employees.push(newEmp);
    await persistence.saveEmployees(employees);
    console.log('Employee added...');
}

/**
 * The UI function for assigning an employee to a shift.
 */
async function scheduleEmployee() {
    let empId = prompt('Enter employee ID: ');
    let shiftId = prompt('Enter shift ID: ');
    let result = await business.assignShift(empId, shiftId);
    console.log(result === "Ok" ? "Shift Recorded" : result);
}

/**
 * A function to interact with the user and display the results of the
 * employee schedule.
 */
async function viewSchedule() {
    let empId = prompt('Enter employee ID: ');
    
    // Get all assignments and shifts to filter
    const assignments = await persistence.getAllAssignments();
    const shifts = await persistence.getAllShifts();
    
    const employeeShiftIds = assignments
        .filter(asn => asn.employeeId === empId)
        .map(asn => asn.shiftId);
        
    const schedule = shifts.filter(sh => employeeShiftIds.includes(sh.shiftId));

    if (schedule.length === 0) {
        console.log('No shifts found for this employee.');
        return;
    }

    console.log('\ndate,start,end,duration');
    for (let s of schedule) {
        const duration = business.computeShiftDuration(s.startTime, s.endTime);
        console.log(`${s.date},${s.startTime},${s.endTime},${duration.toFixed(1)} hrs`);
    }
}

/**
 * The main menu loop.
 */
async function menu() {
    while (true) {
        console.log('\n--- Employee Scheduling System ---');
        console.log('1. Show all employees');
        console.log('2. Add new employee');
        console.log('3. Assign employee to shift');
        console.log('4. View employee schedule');
        console.log('5. Exit');

        let choice = Number(prompt('Choice: '));

        if (choice === 1) await displayEmployees();
        else if (choice === 2) await addNewEmployee();
        else if (choice === 3) await scheduleEmployee();
        else if (choice === 4) await viewSchedule();
        else if (choice === 5) break;
        else console.log('Invalid option');
    }

    console.log('*** Goodbye!');
}

menu();
