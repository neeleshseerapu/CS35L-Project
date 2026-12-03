# Tinder for UCLA Sports

Many students at UCLA who play sports recreationally struggle to find other people to play with who match their skill level. This app helps students connect with other players across all sports and find people to play with.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer) and npm

The app uses our team's hosted Supabase database, so you don't need to set up a database yourself.

## Setup

### 1. Install dependencies

From the project root:

```bash
cd client
npm install
cd ../server
npm install
```

### 2. Add the server environment file

Create a file named `.env` inside the `server/` folder with these values:

```
SUPABASE_URL=...
SUPABASE_SECRET_KEY=...
JWT_SECRET=...
EMAIL_USER=...
EMAIL_PASS=...
```

The actual values are provided separately with our submission. They are not stored in this repository because they give access to our database and email account.

## Running the app

You need two terminal windows, one for the server and one for the client.

**Terminal 1, the server** (runs on http://localhost:3001):

```bash
cd server
node index.js
```

**Terminal 2, the client** (runs on http://localhost:5173):

```bash
cd client
npm run dev
```

Then open http://localhost:5173 in your browser.

To stop either one, press `Ctrl + C` in its terminal.

## Getting started in the app

1. **Sign up** with a UCLA email address (`@ucla.edu` or `@g.ucla.edu`).
2. **Verify your email** with the code sent to your inbox.
3. **Complete your profile** by adding at least one sport. The other pages unlock once your profile has a sport.
