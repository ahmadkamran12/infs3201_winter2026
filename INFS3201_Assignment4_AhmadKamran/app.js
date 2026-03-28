const express = require("express");
const exphbs = require("express-handlebars");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const crypto = require("crypto");
const db = require("./db");
const service = require("./service");

const app = express();
const PORT = 8000;

// Session storage
const sessions = {};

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
app.use(cookieParser());
app.use(express.static("public"));

/**
 * Middleware: Authentication Check
 */
const authCheck = (req, res, next) => {
  const sessionId = req.cookies.sessionId;
  const session = sessions[sessionId];

  if (!session) {
    res.redirect("/login?msg=Login required");
    return;
  }

  const now = Date.now();

  // Expiry check (5 mins)
  if (now - session.lastAccess > 5 * 60 * 1000) {
    delete sessions[sessionId];
    res.clearCookie("sessionId");
    res.redirect("/login?msg=Session expired");
    return;
  }

  // Extend session + cookie
  session.lastAccess = now;
  res.cookie("sessionId", sessionId, { maxAge: 5 * 60 * 1000 });

  req.user = session.username;
  next();
};

/**
 * Public Routes
 */
app.get("/login", (req, res) => {
  res.render("login", { message: req.query.msg });
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.redirect("/login?msg=Missing credentials");
    return;
  }

  const hashedPassword = crypto
    .createHash("sha256")
    .update(password)
    .digest("hex");

  const user = await db.verifyUser(username, hashedPassword);

  if (!user) {
    res.redirect("/login?msg=Invalid username or password");
    return;
  }

  const sessionId = crypto.randomBytes(16).toString("hex");

  sessions[sessionId] = {
    username: username,
    lastAccess: Date.now()
  };

  res.cookie("sessionId", sessionId, { maxAge: 5 * 60 * 1000 });
  res.redirect("/");
});

app.get("/logout", (req, res) => {
  const sessionId = req.cookies.sessionId;

  if (sessionId && sessions[sessionId]) {
    delete sessions[sessionId];
  }

  res.clearCookie("sessionId");
  res.redirect("/login?msg=Logged out successfully");
});

/**
 * Protected Routes Middleware
 */
app.use(authCheck);

/**
 * Middleware: Security Log (AFTER auth)
 */
app.use(async (req, res, next) => {
  const sessionId = req.cookies.sessionId;
  const session = sessions[sessionId];

  const username = session ? session.username : "guest";

  const logEntry = {
    timestamp: new Date(),
    username: username,
    url: req.originalUrl,
    method: req.method
  };

  await db.logAccess(logEntry);
  next();
});

/**
 * Protected Routes
 */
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

  res.render("editEmployee", { employee: data.employee });
});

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