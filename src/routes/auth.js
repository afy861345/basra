import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is required in environment variables");
}

export const authRouter = express.Router();

// REGISTER
authRouter.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: "Name, email, and password are required" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const conn = await pool.getConnection();

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    await conn.beginTransaction();

    const [userResult] = await conn.query(
      "INSERT INTO users (email, password, role) VALUES (?, ?, ?)",
      [normalizedEmail, hashedPassword, "user"]
    );

    const userId = userResult.insertId;

    await conn.query(
      "INSERT INTO profiles (user_id, name) VALUES (?, ?)",
      [userId, name.trim()]
    );

    await conn.commit();

    const token = jwt.sign(
      { id: userId, email: normalizedEmail, role: "user" },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(201).json({
      message: "User registered and profile created",
      token,
    });
  } catch (err) {
    await conn.rollback();

    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email is already registered" });
    }

    console.error("Register error:", err);
    return res.status(500).json({ message: "Registration failed" });
  } finally {
    conn.release();
  }
});

// LOGIN
authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const [rows] = await pool.query(
      "SELECT id, email, password, role FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({ token });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Login failed" });
  }
});

export default authRouter;