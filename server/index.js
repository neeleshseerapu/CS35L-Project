import "dotenv/config"; // loads keys from server/.env into process.env
import express from "express";
import cors from "cors";
import supabase from "./db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import currentUser, { requireVerified } from "./currentUser.js";
import playersRouter from "./players.js";
import eventsRouter from "./events.js";
import messagesRouter from "./messages.js";
import locationsRouter from "./locations.js";
import profileRouter from "./profile.js";
import friendsRouter from "./friends.js";
import notificationsRouter from "./notifications.js";
import crypto from "crypto";
import { sendVerificationCode } from "./email.js";
import { createAttemptLimiter } from "./attemptLimiter.js";


const app = express();
app.use(cors()); // lets the React app (localhost:5173) call this server
app.use(express.json()); // lets us read JSON from req.body

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const MAX_NAME_LENGTH = 50;

const trimmedText = (value) => (typeof value === "string" ? value.trim() : "");
const rawText = (value) => (typeof value === "string" ? value : "");
const failedLogins = createAttemptLimiter({ maxAttempts: 10, windowMs: FIFTEEN_MINUTES });
const wrongCodes = createAttemptLimiter({ maxAttempts: 5, windowMs: FIFTEEN_MINUTES });
const codeResends = createAttemptLimiter({ maxAttempts: 5, windowMs: FIFTEEN_MINUTES });

// sends a verification code to the user's email and saves a hash of it in the database
async function issueVerificationCode(username, email) {
  const code = crypto.randomInt(0, 1000000).toString().padStart(6, "0");

  const verification_code_hash = await bcrypt.hash(code, 10);
  const verification_expires_at = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const { error } = await supabase
    .from("users")
    .update({ verification_code_hash: verification_code_hash, verification_expires_at: verification_expires_at })
    .eq("username", username);

  if (error) {
    throw new Error("Could not save verification code.");
  }

  await sendVerificationCode(email, code);
}

// SIGNUP: create the user's profile in supabase and send them a confirmation email
app.post("/api/auth/signup", async (req, res) => {
  const name = trimmedText(req.body?.name);
  const username = trimmedText(req.body?.username).toLowerCase();
  const email = trimmedText(req.body?.email).toLowerCase();
  const password = rawText(req.body?.password);

  if (!name || !username || !email || !password) {
    return res.status(400).json({ error: "Please fill out all fields." });
  }

  if (name.length > MAX_NAME_LENGTH) {
    return res.status(400).json({
      error: `Your name can be at most ${MAX_NAME_LENGTH} characters.`,
    });
  }

  // Regex!
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({
      error: "Username must be 3-20 letters, numbers, or underscores.",
    });
  }

  if (!/^[^\s@]+@(g\.)?ucla\.edu$/.test(email)) {
    return res
      .status(400)
      .json({ error: "Please use your @ucla.edu or @g.ucla.edu email."
    });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters." });
  }

  const password_hash = await bcrypt.hash(password, 10);

  const { error: userError } = await supabase
    .from("users")
    .insert({ username, email, password_hash });

  if (userError) {
    if (userError.code === "23505") {
      // duplicates
      return res
        .status(409)
        .json({ error: "That username or email is already taken." });
    }
    return res.status(500).json({ error: "Could not create account." });
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .insert({ username, name });

  if (profileError) {
    await supabase.from("users").delete().eq("username", username); // ensuring that an error will not create a user without a profile
    return res.status(500).json({ error: "Could not create profile." });
  }

  try {
    await issueVerificationCode(username, email);
  } catch (err) {
    console.error("Verification email failed:", err.message);
  }

  const token = jwt.sign({ username, verified: false }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  res.status(200).json({ token, username });
});

// LOGIN: check email + password with Supabase
app.post("/api/auth/login", async (req, res) => {
  const password = rawText(req.body?.password);
  const login = trimmedText(req.body?.login).toLowerCase();

  if (!login || !password) {
    return res
      .status(400)
      .json({ error: "Please enter your username or email and password." });
  }

  const attemptKey = `${req.ip}|${login}`;
  if (failedLogins.isBlocked(attemptKey)) {
    return res
      .status(429)
      .json({ error: "Too many failed attempts. Try again in 15 minutes." });
  }

  const column = login.includes("@") ? "email" : "username";

  const { data: user } = await supabase
    .from("users")
    .select("username, password_hash, email_verified")
    .eq(column, login)
    .maybeSingle();

  const passwordMatches =
    user && (await bcrypt.compare(password, user.password_hash));

  if (!passwordMatches) {
    failedLogins.record(attemptKey);
    return res
      .status(401)
      .json({ error: "Incorrect username/email or password." });
  }

  failedLogins.clear(attemptKey);

  const token = jwt.sign({ username: user.username, verified: user.email_verified }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  res.status(200).json({ token, username: user.username });
});

// VERIFY: check the code and then verify the account
app.post("/api/auth/verify", currentUser, async (req, res) => {
  const code = trimmedText(req.body?.code);
  if (!code) {
    return res.status(400).json({ error: "Please enter your code." });
  }

  const { data: user } = await supabase
    .from("users")
    .select("email_verified, verification_code_hash, verification_expires_at")
    .eq("username", req.username)
    .maybeSingle();
  
  if (!user) {
    return res.status(404).json({ error: "Account not found." });
  }

  if (!user.email_verified) {
    if (wrongCodes.isBlocked(req.username)) {
      return res
        .status(429)
        .json({ error: "Too many incorrect codes. Try again in 15 minutes." });
    }

    const expired = !user.verification_expires_at || new Date(user.verification_expires_at) < new Date();
    if (expired) {
      return res.status(400).json({ error: "That code has expired. Request a new one." });
    }

    const codeMatches = user.verification_code_hash && (await bcrypt.compare(code, user.verification_code_hash));
    if (!codeMatches) {
      wrongCodes.record(req.username);
      return res.status(400).json({ error: "Incorrect code." });
    }

    wrongCodes.clear(req.username);

    const { error } = await supabase
      .from("users")
      .update({ email_verified: true, verification_code_hash: null, verification_expires_at: null })
      .eq("username", req.username);
    
    if (error) {
      return res.status(500).json({ error: "Could not verify your account." });
    }
  }
  
  const token = jwt.sign({ username: req.username, verified: true }, process.env.JWT_SECRET, { expiresIn: "1d" });
  res.json({ token, username: req.username });
});

// RESEND: email a new code
app.post("/api/auth/resend", currentUser, async (req, res) => {
  const { data: user } = await supabase
    .from("users")
    .select("email, email_verified")
    .eq("username", req.username)
    .maybeSingle();

  if (!user) {
    return res.status(404).json({ error: "Account not found." });
  }
  if (user.email_verified) {
    return res.status(400).json({ error: "Your email is already verified." });
  }
  if (codeResends.isBlocked(req.username)) {
    return res
      .status(429)
      .json({ error: "Too many codes requested. Try again in 15 minutes." });
  }
  codeResends.record(req.username);

  try {
    await issueVerificationCode(req.username, user.email);
  } catch {
    return res.status(500).json({ error: "Could not send a new code. Try again." });
  }

  res.json({ message: "New code sent." });
});

app.use('/api/players', currentUser, requireVerified, playersRouter);
app.use('/api/events', currentUser, requireVerified, eventsRouter);
app.use('/api/messages', currentUser, requireVerified, messagesRouter);
app.use('/api/locations', currentUser, requireVerified, locationsRouter);
app.use("/api/profile", currentUser, requireVerified, profileRouter);
app.use("/api/friends", currentUser, requireVerified, friendsRouter);
app.use("/api/notifications", currentUser, requireVerified, notificationsRouter);

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The request was not valid JSON." });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "The request was too large." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

app.listen(3001, () => console.log('Server running on http://localhost:3001'));
