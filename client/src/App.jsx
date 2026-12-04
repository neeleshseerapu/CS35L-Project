import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getToken } from "./api.js";
import Login from "./Login.jsx";
import SignUp from "./SignUp.jsx";
import MyProfilePage from "./MyProfilePage.jsx";
import Events from "./Events.jsx";
import Layout from "./Layout.jsx";
import Home from "./Home.jsx";
import FindPlayers from "./FindPlayers.jsx";
import PlayerProfile from "./PlayerProfile.jsx";
import Messages from "./Messages.jsx";
import Conversation from "./Conversation.jsx";
import Friends from "./Friends.jsx";
import FriendsMap from "./FriendsMap.jsx";
import Verify from "./Verify.jsx";
import CampusMap from "./Map.jsx";
import LocationPage from "./LocationPage.jsx";
import Settings from "./Settings.jsx";
import AuthLayout from "./AuthLayout.jsx";
import NotFound from "./NotFound.jsx";
import PageBoundary from "./PageBoundary.jsx";

// handles case where user is logged out vs when they are logged in
function RootRedirect() {
  return <Navigate to={getToken() ? "/home" : "/login"} replace />;
}

// Sends logged-in users to the home page instead of the login or signup page.
function LoggedOutOnly({ children }) {
  return getToken() ? <Navigate to="/home" replace /> : children;
}

export default function App() {
  return (
    <BrowserRouter>
      <PageBoundary>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          {/* Pages for users who are logged out or haven't verified yet. */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoggedOutOnly><Login /></LoggedOutOnly>} />
            <Route path="/signup" element={<LoggedOutOnly><SignUp /></LoggedOutOnly>} />
            <Route path="/verify" element={<Verify />} />
          </Route>
          {/* The main app. Layout makes sure the user is logged in. */}
          <Route element={<Layout />}>
            <Route path="/profile" element={<MyProfilePage />} />
            <Route path="/home" element={<Home />} />
            <Route path="/players" element={<FindPlayers />} />
            <Route path="/players/:username" element={<PlayerProfile />} />
            <Route path="/map" element={<CampusMap />} />
            <Route path="/map/:name" element={<LocationPage />} />
            <Route path="/friends/map" element={<FriendsMap />} />
            <Route path="/events" element={<Events />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/messages/:username" element={<Conversation />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </PageBoundary>
    </BrowserRouter>
  );
}
