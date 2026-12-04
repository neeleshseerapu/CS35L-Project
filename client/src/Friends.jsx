import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api.js";

export default function Friends() {
   const [lists, setLists] = useState(null);
   const [error, setError] = useState("");
   // bumping version re-runs the fetch below to refresh the lists
   const [busy, setBusy] = useState(null);
   const [version, setVersion] = useState(0);

   useEffect(() => {
      let cancelled = false;

      api("/api/friends")
         .then((data) => {
            if (cancelled) return;
            setLists(data);
            setError("");
         })
         .catch((err) => {
            if (!cancelled) setError(err.message);
         });

      return () => {
         cancelled = true;
      };
   }, [version]);

   // run a friend action, then reload the list
   // [GenAI Use] Prompt: create a Friends page helper that runs
   // accept, decline and remove requests and reloads the friends
   // lists after
   // [GenAI Use] LLM Response Start
   async function act(username, path, method) {
      setBusy(username);
      setError("");
      try {
         await api(path, { method });
         setVersion((v) => v + 1);
      } catch (err) {
         setError(err.message);
      } finally {
         setBusy(null);
      }
   }
   // [GenAI Use] LLM Response End
   // [GenAI Use] Reflection: act lets every button on the Friends page share
   // one helper instead of repeating the same try/catch three times. busy holds
   // the username being acted on, so only that row's buttons are disabled while
   // the request runs. Bumping version re-runs the effect that loads the lists,
   // so the page shows the server's latest state instead of me editing the
   // lists by hand. The finally block clears busy even if the request fails.
   // I tested it by accepting and removing a friend, and the lists updated.

   const profileLink = (person) => (
      <Link
         className="card-title"
         to={`/players/${encodeURIComponent(person.username)}`}
      >
         {person.name}
      </Link>
   );

   return (
      <main className="page">
         <h1>Friends</h1>
         <p className="profile-actions">
            <Link className="btn" to="/friends/map">
               Friends map
            </Link>
         </p>
         {error && <p className="error">{error}</p>}
         {!lists && !error && <p>Loading...</p>}

         {lists && (
            <>
               <h2>Friend requests</h2>
               {lists.incoming.length === 0 ? (
                  <p className="empty">No new friend requests.</p>
               ) : (
                  <ul className="card-list">
                     {lists.incoming.map((person) => {
                        const who = encodeURIComponent(person.username);
                        return (
                           <li
                              className="card friend-row"
                              key={person.username}
                           >
                              {profileLink(person)}
                              <span className="friend-actions">
                                 <button
                                    className="btn"
                                    disabled={busy === person.username}
                                    onClick={() =>
                                       act(
                                          person.username,
                                          `/api/friends/requests/${who}/accept`,
                                          "POST",
                                       )
                                    }
                                 >
                                    Accept
                                 </button>
                                 <button
                                    className="btn btn-secondary"
                                    disabled={busy === person.username}
                                    onClick={() =>
                                       act(
                                          person.username,
                                          `/api/friends/requests/${who}`,
                                          "DELETE",
                                       )
                                    }
                                 >
                                    Decline
                                 </button>
                              </span>
                           </li>
                        );
                     })}
                  </ul>
               )}

               <h2>My friends</h2>
               {lists.friends.length === 0 ? (
                  <p className="empty">
                     No friends yet. Find someone on{" "}
                     <Link to="/players">Find Players</Link> and click "Add
                     friend".
                  </p>
               ) : (
                  <ul className="card-list">
                     {lists.friends.map((person) => (
                        <li className="card friend-row" key={person.username}>
                           {profileLink(person)}
                           <button
                              className="btn btn-secondary"
                              disabled={busy === person.username}
                              onClick={() =>
                                 act(
                                    person.username,
                                    `/api/friends/${encodeURIComponent(person.username)}`,
                                    "DELETE",
                                 )
                              }
                           >
                              Remove
                           </button>
                        </li>
                     ))}
                  </ul>
               )}

               {lists.outgoing.length > 0 && (
                  <>
                     <h2>Sent requests</h2>
                     <ul className="card-list">
                        {lists.outgoing.map((person) => (
                           <li
                              className="card friend-row"
                              key={person.username}
                           >
                              {profileLink(person)}
                              <span className="card-meta">Pending</span>
                           </li>
                        ))}
                     </ul>
                  </>
               )}
            </>
         )}
      </main>
   );
}
