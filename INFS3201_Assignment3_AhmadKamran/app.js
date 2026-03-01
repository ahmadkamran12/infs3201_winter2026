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

db.connect().then(() => {
  app.listen(PORT, () =>
    console.log(`Server running at http://localhost:${PORT}`)
  );
});