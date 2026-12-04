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
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from './api.js';
import './FriendsMap.css';

const REFRESH_MS = 10000;
const UPLOAD_MS = 15000;
const CAMPUS_CENTER = [34.0722, -118.447];
const DEFAULT_ZOOM = 15;
const CLOSEST_ZOOM = 16;
const PERMISSION_DENIED = 1;
const MY_MARKER_STYLE = { color: '#ffd100', fillColor: '#2774ae', fillOpacity: 1, weight: 3 };

const SHARING_LABELS = {
    none: 'Not sharing',
    request_sent: 'Request pending',
    request_received: 'Wants to share locations with you',
};

const formatTime = (value) =>
    new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

const toPoint = (location) => [location.latitude, location.longitude];
// refit the map only when the visible users change
function FitToPoints({ points, signature }) {
    const map = useMap();
    const pointsRef = useRef(points);

    useEffect(() => {
        pointsRef.current = points;
    });

    useEffect(() => {
        if (pointsRef.current.length > 0) {
            map.fitBounds(pointsRef.current, { padding: [40, 40], maxZoom: CLOSEST_ZOOM });
        }
    }, [map, signature]);

    return null;
}

function describeSharing(friend) {
    if (friend.sharing !== 'sharing') return SHARING_LABELS[friend.sharing];
    if (!friend.location) return 'Sharing, but their location is not available yet';
    return `Sharing · updated ${formatTime(friend.location.updatedAt)}`;
}

export default function FriendsMap() {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [busy, setBusy] = useState(null);
    const [version, setVersion] = useState(0);
    const [myPosition, setMyPosition] = useState(null);
    const [positionProblem, setPositionProblem] = useState('');
    const latestPosition = useRef(null);

    const friends = data ? data.friends : [];
    const located = friends.filter((friend) => friend.location);
    const sharingCount = friends.filter((friend) => friend.sharing === 'sharing').length;
    const isSharing = sharingCount > 0;
    const canLocate = 'geolocation' in navigator;

    useEffect(() => {
        let cancelled = false;

        api('/api/locations')
            .then((loaded) => {
                if (cancelled) return;
                setData(loaded);
                setError('');
            })
            .catch((err) => {
                if (cancelled) return;
                setError(err.message);
            });

        return () => {
            cancelled = true;
        };
    }, [version]);
    // periodically refresh friends' locations and sharing status
    useEffect(() => {
        const timer = setInterval(() => setVersion((current) => current + 1), REFRESH_MS);
        return () => clearInterval(timer);
    }, []);
    // track and upload location only while sharing is active
    useEffect(() => {
        if (!isSharing || !canLocate) return;

        function upload() {
            if (!latestPosition.current) return;
            api('/api/locations/me', { method: 'PUT', body: latestPosition.current }).catch(() => {});
        }

        const watchId = navigator.geolocation.watchPosition(
            (position) => {
                const isFirstFix = !latestPosition.current;
                latestPosition.current = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                };
                setMyPosition(latestPosition.current);
                setPositionProblem('');
                // upload immediately instead of waiting for the next interval
                if (isFirstFix) upload();
            },
            (problem) => {
                setPositionProblem(
                    problem.code === PERMISSION_DENIED
                        ? 'Location access is blocked in your browser, so your friends cannot see you.'
                        : 'Your location is not available right now, so your friends cannot see you.'
                );
            },
            { enableHighAccuracy: true }
        );
        const timer = setInterval(upload, UPLOAD_MS);

        return () => {
            navigator.geolocation.clearWatch(watchId);
            clearInterval(timer);
            latestPosition.current = null;
        };
    }, [isSharing, canLocate]);

    async function changeSharing(friend, path, method) {
        setBusy(friend.username);
        try {
            await api(path, { method });
            setActionError('');
        } catch (err) {
            setActionError(err.message);
        }
        setVersion((current) => current + 1);
        setBusy(null);
    }

    const sharePath = (friend) => `/api/locations/shares/${encodeURIComponent(friend.username)}`;
    const showMe = isSharing && myPosition;
    const points = [...located.map((friend) => toPoint(friend.location)), ...(showMe ? [toPoint(myPosition)] : [])];
    const signature = [...located.map((friend) => friend.username), showMe ? 'me' : ''].join(',');

    let myStatus = 'Your location stays private until a friend accepts a sharing request.';
    if (isSharing && !canLocate) {
        myStatus = 'This browser cannot share your location, so your friends cannot see you.';
    } else if (isSharing && positionProblem) {
        myStatus = positionProblem;
    } else if (isSharing && myPosition) {
        myStatus = `Sharing your location with ${sharingCount} ${sharingCount === 1 ? 'friend' : 'friends'} while this page is open.`;
    } else if (isSharing) {
        myStatus = 'Finding your location...';
    }

    return (
        <main className="page friends-map-page">
            <Link className="back-link" to="/friends">← Back to Friends</Link>
            <h1>Friends Map</h1>

            {error && <p className="error">{error}</p>}

            {data && (
                <>
                    <p className="hint" role="status">{myStatus}</p>

                    <MapContainer
                        className="friends-map"
                        center={CAMPUS_CENTER}
                        zoom={DEFAULT_ZOOM}
                        scrollWheelZoom={false}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <FitToPoints points={points} signature={signature} />
                        {showMe && (
                            <CircleMarker center={toPoint(myPosition)} radius={9} pathOptions={MY_MARKER_STYLE}>
                                <Popup>
                                    <strong>You</strong>
                                </Popup>
                            </CircleMarker>
                        )}
                        {located.map((friend) => (
                            <Marker key={friend.username} position={toPoint(friend.location)} title={friend.name}>
                                <Popup>
                                    <strong>{friend.name}</strong>
                                    <br />
                                    Last updated {formatTime(friend.location.updatedAt)}
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>

                    {isSharing && located.length === 0 && (
                        <p className="empty">None of your friends have a location to show right now.</p>
                    )}

                    <h2>Location sharing</h2>
                    {actionError && <p className="error">{actionError}</p>}

                    {friends.length === 0 ? (
                        <p className="empty">
                            You can share locations with friends. <Link to="/friends">Add a friend first.</Link>
                        </p>
                    ) : (
                        <ul className="card-list">
                            {friends.map((friend) => (
                                <li className="card share-row" key={friend.username}>
                                    <span className="share-who">
                                        <Link className="card-title" to={`/players/${encodeURIComponent(friend.username)}`}>
                                            {friend.name}
                                        </Link>
                                        <span className="card-meta">{describeSharing(friend)}</span>
                                    </span>
                                    <span className="share-actions">
                                        {friend.sharing === 'none' && (
                                            <button
                                                className="btn"
                                                disabled={busy === friend.username}
                                                onClick={() => changeSharing(friend, sharePath(friend), 'POST')}
                                            >
                                                Request location sharing
                                            </button>
                                        )}
                                        {friend.sharing === 'request_sent' && (
                                            <button
                                                className="btn btn-secondary"
                                                disabled={busy === friend.username}
                                                onClick={() => changeSharing(friend, sharePath(friend), 'DELETE')}
                                            >
                                                Cancel request
                                            </button>
                                        )}
                                        {friend.sharing === 'request_received' && (
                                            <>
                                                <button
                                                    className="btn"
                                                    disabled={busy === friend.username}
                                                    onClick={() => changeSharing(friend, `${sharePath(friend)}/accept`, 'POST')}
                                                >
                                                    Accept
                                                </button>
                                                <button
                                                    className="btn btn-secondary"
                                                    disabled={busy === friend.username}
                                                    onClick={() => changeSharing(friend, sharePath(friend), 'DELETE')}
                                                >
                                                    Decline
                                                </button>
                                            </>
                                        )}
                                        {friend.sharing === 'sharing' && (
                                            <button
                                                className="btn btn-secondary"
                                                disabled={busy === friend.username}
                                                onClick={() => changeSharing(friend, sharePath(friend), 'DELETE')}
                                            >
                                                Stop sharing
                                            </button>
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
        </main>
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
