# Tinder for UCLA Sports

Many students at UCLA who play sports recreationally struggle to find other people to play with who match their skill level. This app helps students connect with other players across all sports and find people to play with.

## Prerequisites

- [Node.js](https://nodejs.org/) (v22.12 or newer) and npm. Check your version with `node -v`.
- [Git](https://git-scm.com/), to clone the repository
- A UCLA email address (`@ucla.edu` or `@g.ucla.edu`), to sign up and receive the verification code
- A current desktop browser such as Chrome

The app uses our team's hosted Supabase database, so you don't need to set up a database yourself.

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/neeleshseerapu/CS35L-Project.git
cd CS35L-Project
```

### 2. Install dependencies

From the project root:

```bash
cd client
npm install
cd ../server
npm install
```

### 3. Add the server environment file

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

## Troubleshooting

- **"Something went wrong" on a page:** make sure the server is running and nothing else is using ports 3001 or 5173.
- **No verification email:** check spam, or press "Resend code". Codes expire after 15 minutes.
- **"Too many failed attempts":** wait 15 minutes or restart the server.
- **Location missing on the friends map:** allow location access for the site in your browser, then reload.
- **Server exits on startup:** check that `server/.env` exists with all five values.

## Database Class Diagram (Built in SE Book UML Editor)
![Database Class Diagram](client/src/assets/database-class-diagram.svg)

## Bruin Verification Sequence Diagram (Built in SE Book UML Editor)
![Bruin Verification Sequence Diagram](client/src/assets/verification-sequence-diagram.svg)
