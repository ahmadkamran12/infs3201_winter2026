const express = require("express");
const exphbs = require("express-handlebars");
const bodyParser = require("body-parser");
const db = require("./db");
const service = require("./service");

const app = express();
const PORT = 8000;

app.engine(
  "hbs",
  exphbs.engine({
    extname: ".hbs",
    defaultLayout: false  
  })
);
app.set("view engine", "hbs");
app.set("views", __dirname + "/views");

app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static("public"));

app.get("/", async (req, res) => {
  const employees = await service.listEmployees();
  res.render("landing", { employees });
});

app.get("/employee/:id", async (req, res) => {
  const id = req.params.id;
  const data = await service.getEmployeeDetails(id);

  if (!data.employee) {
    res.status(404).send("Employee not found");
    return;
  }

  res.render("employeeDetails", {
    employee: data.employee,
    shifts: data.shifts
  });
});

app.get("/employee/:id/edit", async (req, res) => {
  const id = req.params.id;
  const data = await service.getEmployeeDetails(id);

  if (!data.employee) {
    res.status(404).send("Employee not found");
    return;
  }

  // res.render("editEmployee", data.employee);
  res.render("editEmployee", { employee: data.employee });
});

/**
 * Handle edit form (POST)
 */
app.post("/employee/:id/edit", async (req, res) => {
  const id = req.params.id;
  const name = req.body.name || "";
  const phone = req.body.phone || "";
  const validation = service.validateEmployeeForm(name, phone);

  if (!validation.ok) {
    res.send(validation.message);
    return;
  }

  await db.updateEmployee(id, validation.name, validation.phone);
  res.redirect("/");
});

db.connect().then(() => {
  app.listen(PORT, () =>
    console.log(`Server running at http://localhost:${PORT}`)
  );
});