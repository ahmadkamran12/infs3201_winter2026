const prompt = require('prompt-sync')()
const logic = require('./logic')

async function displayEmployees() {
    const storage = require('./storage')
    let employees = await storage.getAllEmployees()

    console.log('Employee ID  Name                Phone')
    console.log('-----------  ------------------- ---------')

    for (let emp of employees) {
        console.log(`${emp.employeeId.padEnd(13)}${emp.name.padEnd(20)}${emp.phone}`)
    }
}

async function addNewEmployee() {
    let name = prompt('Enter employee name: ')
    let phone = prompt('Enter phone number: ')
    await logic.addEmployee(name, phone)
    console.log('Employee added...')
}

async function scheduleEmployee() {
    let empId = prompt('Enter employee ID: ')
    let shiftId = prompt('Enter shift ID: ')
    let result = await logic.assignShift(empId, shiftId)
    console.log(result === "Ok" ? "Shift Recorded" : result)
}

async function viewSchedule() {
    let empId = prompt('Enter employee ID: ')
    let shifts = await logic.getEmployeeShifts(empId)

    console.log('\ndate,start,end')
    for (let s of shifts) {
        console.log(`${s.date},${s.startTime},${s.endTime}`)
    }
}

async function menu() {
    while (true) {
        console.log('\n1. Show all employees')
        console.log('2. Add new employee')
        console.log('3. Assign employee to shift')
        console.log('4. View employee schedule')
        console.log('5. Exit')

        let choice = Number(prompt('Choice: '))

        if (choice === 1) await displayEmployees()
        else if (choice === 2) await addNewEmployee()
        else if (choice === 3) await scheduleEmployee()
        else if (choice === 4) await viewSchedule()
        else if (choice === 5) break
        else console.log('Invalid option')
    }

    console.log('*** Goodbye!')
}

menu()
