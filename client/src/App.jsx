import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login.jsx';
import SignUp from './SignUp.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/profile" element={<h1>Profile Placeholder</h1>} />
        <Route path="/events" element={<h1>Events Placeholder</h1>} />
      </Routes>
    </BrowserRouter>
  );
}
