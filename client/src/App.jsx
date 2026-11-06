import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login.jsx';
import SignUp from './SignUp.jsx';
import VerifyEmail from './VerifyEmail.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/verify" element={<VerifyEmail />} />
        <Route path="/profile" element={<h1>Profile (Yiska's page goes here)</h1>} />
      </Routes>
    </BrowserRouter>
  );
}