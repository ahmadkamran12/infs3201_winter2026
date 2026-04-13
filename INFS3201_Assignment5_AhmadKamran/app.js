const express = require("express");
const exphbs = require("express-handlebars");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const crypto = require("crypto");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("./db");
const service = require("./service");
const emailSystem = require("./emailSystem");

const app = express();
const PORT = 8000;

const sessions = {};
const pendingLogins = {};

/**
 * MULTER CONFIG
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF documents allowed"), false);
    }
  }
});

// Handle multer errors globally
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    res.send("File upload error: " + err.message);
    return;
  } else if (err) {
    res.send(err.message);
    return;
  }
  next();
});

app.engine("hbs", exphbs.engine({ extname: ".hbs", defaultLayout: false }));
app.set("view engine", "hbs");
app.set("views", __dirname + "/views");

app.use(bodyParser.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static("public"));

/**
 * AUTH MIDDLEWARE
 */
const authCheck = (req, res, next) => {
  const sessionId = req.cookies.sessionId;
  const session = sessions[sessionId];

  if (!session) {
    res.redirect("/login?msg=Please login to continue");
    return;
  }

  const now = Date.now();

  if (now - session.lastAccess > 5 * 60 * 1000) {
    delete sessions[sessionId];
    res.clearCookie("sessionId");
    res.redirect("/login?msg=Session expired");
    return;
  }

  session.lastAccess = now;

  // Extend cookie
  res.cookie("sessionId", sessionId, { maxAge: 5 * 60 * 1000 });

  next();
};

/**
 * PUBLIC ROUTES
 */
app.get("/login", (req, res) => {
  res.render("login", { message: req.query.msg });
});

/**
 * LOGIN (START 2FA)
 */
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  const user = await db.getUserByUsername(username);

  if (!user) {
    res.redirect("/login?msg=Invalid username or password");
    return;
  }

  if (user.locked) {
    res.redirect("/login?msg=Account is locked");
    return;
  }

  const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");

  if (user.password === hashedPassword) {

    await db.updateUser(username, { loginAttempts: 0 });

    const code = Math.floor(100000 + Math.random() * 900000).toString();

    pendingLogins[username] = {
      code: code,
      expires: Date.now() + 3 * 60 * 1000
    };

    emailSystem.send2FACode(username, code);

    // 👉 Go to 2FA page
    res.redirect(`/2fa?username=${username}`);

  } else {

    const attempts = (user.loginAttempts || 0) + 1;
    let updates = { loginAttempts: attempts };

    if (attempts === 3) {
      emailSystem.sendSuspiciousActivity(username);
    }

    if (attempts >= 10) {
      updates.locked = true;
      emailSystem.sendAccountLocked(username);
    }

    await db.updateUser(username, updates);

    res.redirect("/login?msg=Invalid username or password");
  }
});


// ==========================
// ✅ COMMIT 5 — 2FA ROUTES
// ==========================

/**
 * 2FA PAGE
 */
app.get("/2fa", (req, res) => {
  const username = req.query.username;
  res.render("2fa", { username });
});

/**
 * VERIFY 2FA
 */
app.post("/verify-2fa", async (req, res) => {
  const { username, code } = req.body;

  const pending = pendingLogins[username];

  if (pending && pending.code === code && Date.now() < pending.expires) {

    delete pendingLogins[username];

    const sessionId = crypto.randomBytes(16).toString("hex");

    sessions[sessionId] = {
      username: username,
      lastAccess: Date.now()
    };

    res.cookie("sessionId", sessionId, { maxAge: 5 * 60 * 1000 });

    res.redirect("/");

  } else {
    res.redirect("/login?msg=Invalid or expired 2FA code");
  }
});

/**
 * LOGOUT
 */
app.get("/logout", (req, res) => {
  const sessionId = req.cookies.sessionId;

  if (sessionId && sessions[sessionId]) {
    delete sessions[sessionId];
  }

  res.clearCookie("sessionId");
  res.redirect("/login?msg=Logged out successfully");
});

/**
 * PROTECTED ROUTES
 */
app.use(authCheck);

/**
 * SECURITY LOG (AFTER AUTH)
 */
app.use(async (req, res, next) => {
  const sessionId = req.cookies.sessionId;
  const session = sessions[sessionId];

  const logEntry = {
    timestamp: new Date(),
    username: session.username,
    url: req.originalUrl,
    method: req.method
  };

  await db.logAccess(logEntry);
  next();
});

/**
 * MAIN ROUTES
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

/**
 * FILE UPLOAD
 */
app.post("/employee/:id/upload", authCheck, upload.single("document"), async (req, res) => {
  const id = req.params.id;

  const employee = await db.getEmployeeById(id);

  if (!employee) {
    res.status(404).send("Employee not found");
    return;
  }

  const docs = employee.documents || [];

  if (docs.length >= 5) {
    res.send("Maximum 5 documents allowed");
    return;
  }

  if (!req.file) {
    res.send("No file uploaded or invalid file type");
    return;
  }

  const newDoc = {
    filename: req.file.filename,
    originalname: req.file.originalname,
    uploadDate: new Date()
  };

  await db.addEmployeeDocument(id, newDoc);

  res.redirect("/employee/" + id);
});

/**
 * PROTECTED DOCUMENT ACCESS
 */
app.get("/document/:filename", (req, res) => {
  const filePath = path.join(__dirname, "uploads", req.params.filename);

  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).send("File not found");
  }
});

/**
 * EDIT EMPLOYEE
 */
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