import "dotenv/config"; // loads keys from server/.env into process.env
import express from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import currentUser from "./currentUser.js";
import playersRouter from "./players.js";
import eventsRouter from "./events.js";
import messagesRouter from "./messages.js";
import profileRouter from "./profile.js";
import friendsRouter from "./friends.js";
const app = express();
app.use(cors()); // lets the React app (localhost:5173) call this server
app.use(express.json()); // lets us read JSON from req.body

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } },
);

// SIGNUP: create the user's profile in supabase and send them a confirmation email
app.post("/api/auth/signup", async (req, res) => {
  const { name, password } = req.body;
  let { username, email } = req.body;

  username = username?.trim().toLowerCase();
  email = email?.trim().toLowerCase();

  if (!name || !username || !email || !password) {
    return res.status(400).json({ error: "Please fill out all fields." });
  }

  // Regex!
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({
      error: "Username must be 3-20 letters, numbers, or underscores.",
    });
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email." });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters." });
  }

  const password_hash = await bcrypt.hash(password, 10);

  const { error: userError } = await supabaseAdmin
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

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .insert({ username, name });

  if (profileError) {
    await supabaseAdmin.from("users").delete().eq("username", username); // ensuring that an error will not create a user without a profile
    return res.status(500).json({ error: "Could not create profile." });
  }

  const token = jwt.sign({ username }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  res.status(200).json({ token, username });

  //res.status(200).json({ message: "Confirmation email sent." });
});

// LOGIN: check email + password with Supabase
app.post("/api/auth/login", async (req, res) => {
  const { password } = req.body;
  const login = req.body.login?.trim().toLowerCase();

  if (!login || !password) {
    return res
      .status(400)
      .json({ error: "Please enter your username or email and password." });
  }

  const column = login.includes("@") ? "email" : "username";

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("username, password_hash")
    .eq(column, login)
    .maybeSingle();

  const passwordMatches =
    user && (await bcrypt.compare(password, user.password_hash));

  if (!passwordMatches) {
    return res
      .status(401)
      .json({ error: "Incorrect username/email or password." });
  }

  const token = jwt.sign({ username: user.username }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  res.status(200).json({ token, username: user.username });
});

app.use("/api/players", currentUser, playersRouter);
app.use("/api/events", currentUser, eventsRouter);
app.use("/api/messages", currentUser, messagesRouter);
app.use("/api/profile", currentUser, profileRouter);
app.use("/api/friends", currentUser, friendsRouter);
app.listen(3001, () => console.log("Server running on http://localhost:3001"));
