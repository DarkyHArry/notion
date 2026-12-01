const path = require("path");
const fs = require("fs");
const express = require("express");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const multer = require("multer");
const dotenv = require("dotenv");

// Resolve the backend .env relative to this file, not the process working
// directory. This keeps JWT configuration reliable when started from the
// repository root, a process manager, or a hosting provider.
dotenv.config({ path: path.join(__dirname, ".env") });

if (typeof process.env.JWT_KEY !== "string" || !process.env.JWT_KEY.trim()) {
  throw new Error(
    "JWT_KEY não configurada. Defina JWT_KEY no ambiente do backend ou em backend/.env."
  );
}

const pagesRoutes = require("./routes/pages");
const usersRoutes = require("./routes/users");

// Configuration where images should be stored and named
const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      const pageId = req.query.pageId;
      if (!pageId) {
        const err = new Error("Cannot upload image. No page id provided.");
        err.statusCode = 422;
        throw err;
      }
      const dir = `images/${pageId}`;
      fs.access(dir, (err) => {
        if (err) {
          return fs.mkdir(dir, (err) => cb(err, dir));
        } else {
          return cb(null, dir);
        }
      });
    } catch (err) {
      console.log(err);
      return cb(err, dir);
    }
  },
  filename: (req, file, cb) => {
    const hash =
      new Date().getTime().toString(36) + Math.random().toString(36).slice(2);
    cb(null, hash + "-" + file.originalname);
  },
});

// Only allow image files to be uploaded
const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === "image/png" ||
    file.mimetype === "image/jpg" ||
    file.mimetype === "image/jpeg"
  ) {
    cb(null, true);
  } else {
    cb(null, false);
  }
};

const app = express();

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader(
    "Access-Control-Allow-Origin",
    process.env.FRONTEND_URL || "http://localhost:3000"
  );
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS, PUT, DELETE"
  );
  next();
});

app.use(bodyParser.json({ limit: "2mb" }));
app.use(cookieParser());

app.use(
  multer({
    storage: fileStorage,
    limits: { fileSize: 1024 * 1024 * 5 }, // 5MB
    fileFilter: fileFilter,
  }).single("image")
);

app.use("/images", express.static(path.join(__dirname, "images")));
app.use("/pages", pagesRoutes);
app.use("/users", usersRoutes);

// Error Handling
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  if (process.env.NODE_ENV !== "test") {
    const summary = `[API] ${req.method} ${req.route?.path || req.path} | HTTP ${status} | ${err.message}`;
    if (status >= 500) console.error(summary, err);
    else console.warn(summary);
  }
  const message = err.message;
  const data = err.data;
  res.status(status).json({ message: message, errCode: status, data: data });
});

module.exports = app;
