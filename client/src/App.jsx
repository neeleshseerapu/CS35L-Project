import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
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

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route element={<Layout />}>
          <Route path="/profile" element={<MyProfilePage />} />
          <Route path="/home" element={<Home />} />
          <Route path="/players" element={<FindPlayers />} />
          <Route path="/players/:username" element={<PlayerProfile />} />
          <Route path="/events" element={<Events />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/messages/:username" element={<Conversation />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
