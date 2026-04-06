import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminDashboard from './AdminDashboard.jsx';
import ShowApp from './ShowApp.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ShowApp />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
