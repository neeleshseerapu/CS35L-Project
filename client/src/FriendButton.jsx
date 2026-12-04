import { useState } from "react";
import { api } from "./api.js";

export default function FriendButton({ username, status, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const who = encodeURIComponent(username);

  // Sends the friend request action, then passes the new status up to the parent.
  async function run(path, method) {
    setBusy(true);
    setError("");
    try {
      const data = await api(path, { method });
      onChange(data.friendStatus);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {status === "none" && (
        <button
          className="btn"
          disabled={busy}
          onClick={() => run(`/api/friends/requests/${who}`, "POST")}
        >
          Add friend
        </button>
      )}
      {status === "request_sent" && (
        <button className="btn btn-secondary" disabled>
          Friend request pending
        </button>
      )}
      {status === "request_received" && (
        <>
          <button
            className="btn"
            disabled={busy}
            onClick={() => run(`/api/friends/requests/${who}/accept`, "POST")}
          >
            Accept friend request
          </button>
          <button
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => run(`/api/friends/requests/${who}`, "DELETE")}
          >
            Decline
          </button>
        </>
      )}
      {status === "friends" && (
        <>
          <span className="tag">Friends ✓</span>
          <button
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => run(`/api/friends/${who}`, "DELETE")}
          >
            Remove friend
          </button>
        </>
      )}
      {error && <span className="error">{error}</span>}
    </>
  );
}
