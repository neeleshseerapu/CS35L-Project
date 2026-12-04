// [Anant GenAI Use] Prompt: "in this file, go through the functions i've created and double check
//   their implementations through a test suite you create, making sure to properly test each edge
//   case (boundaries, extreme values, invalid values, etc.). imagine yourself as a full stress
//   tester and ensure that these functions uphold their use case. once you finish this, report back
//   to me with which functions fail which tests, and why you believe they fail. furthermore, i want
//   you to suggest any potential refactors to these functions that help increase implementation ease
//   and brevity, but make sure to not touch functionality. each function should operate the same
//   logically as it did before, with the only changes being semantic in order to increase
//   readability. if a change is simply cosmetic or for the sake of a change, don't make it. you
//   should only make refactors that impact the code in a meaningful way according to strong
//   refactoring principles. give a report on the refactors you made and why, so i can properly
//   review it and ensure they all make sense."
// [Anant GenAI Use] LLM Response Start
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "./api.js";

const REFRESH_MS = 10000;
const MAX_BADGE = 99;
// where clicking each notification type takes you
const PAGE_FOR_TYPE = { message: "/messages", friend_request: "/friends" };

const formatTime = (value) =>
  new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function NotificationBell() {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const bellRef = useRef(null);

  // refresh the badge on a timer and on every page change
  useEffect(() => {
    let cancelled = false;

    api("/api/notifications/unread-count")
      .then((data) => {
        if (!cancelled) setUnreadCount(data.unreadCount);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [version, location.pathname]);

  useEffect(() => {
    const timer = setInterval(
      () => setVersion((current) => current + 1),
      REFRESH_MS,
    );
    return () => clearInterval(timer);
  }, []);

  // close panel on outside click or escape
  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e) {
      if (!bellRef.current.contains(e.target)) setOpen(false);
    }

    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // load list, then mark everything up to newest one as read
  async function openPanel() {
    setOpen(true);
    setNotifications(null);
    setError("");

    try {
      const loaded = await api("/api/notifications");
      setNotifications(loaded);

      if (loaded.some((notification) => !notification.read)) {
        await api("/api/notifications/read", {
          method: "POST",
          body: { through: loaded[0].createdAt },
        });
        setVersion((current) => current + 1);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const label =
    unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";

  return (
    <div className="bell" ref={bellRef}>
      <button
        type="button"
        className="bell-button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="bell-count">
            {unreadCount > MAX_BADGE ? `${MAX_BADGE}+` : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section className="notification-panel" aria-label="Notifications">
          <header className="notification-panel-header">
            <span className="card-title">Notifications</span>
            <Link
              className="back-link"
              to="/settings"
              onClick={() => setOpen(false)}
            >
              Settings
            </Link>
          </header>

          {error && <p className="error">{error}</p>}
          {!notifications && !error && <p className="empty">Loading...</p>}
          {notifications && notifications.length === 0 && (
            <p className="empty">No notifications yet.</p>
          )}

          {notifications && notifications.length > 0 && (
            <ul className="notification-list">
              {notifications.map((notification) => (
                <li
                  className={`notification${notification.read ? "" : " notification-unread"}`}
                  key={notification.id}
                >
                  <p className="notification-body">
                    {PAGE_FOR_TYPE[notification.type] ? (
                      <Link
                        to={PAGE_FOR_TYPE[notification.type]}
                        onClick={() => setOpen(false)}
                      >
                        {notification.body}
                      </Link>
                    ) : (
                      notification.body
                    )}
                  </p>
                  <span className="notification-time">
                    {!notification.read && (
                      <span className="tag tag-unread">New</span>
                    )}
                    {formatTime(notification.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
// [Anant GenAI Use] LLM Response End
// [Anant GenAI Use] Reflection: for each file, it provided a good suite that properly stress
//   tested each function for my functionalities and ensured that they behaved the way they were
//   supposed to. for any tests that failed, i made the corresponding changes and tested them both
//   through the suite it created and as a user to make sure they worked properly. as for the
//   refactor, it made very intelligent refactoring decisions that by and large reduced the fluff in
//   my code. after it was done, it had streamlined my implementations significantly, with some minor
//   errors (changes in logic, not actual errors) that i was able to catch in its report and fix.
//   while it overall didn't change any functionality, it made readability much better and made it
//   much easier for teammates to understand the implementation, which improves our bus factor.
/*further note, i repeatedly used this prompt for files that were related to buggy features.
  while the majority of the code is still what i originally wrote or very small syntactic changes, 
  ai still assisted and gave me output i looked at so i wanted to report the whole file in order to 
  account for those small changes, including indentation and such. */
