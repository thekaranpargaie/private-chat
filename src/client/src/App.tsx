import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './components/HomePage.tsx';
import RoomPage from './components/RoomPage.tsx';

export default function App() {
  return (
    <div className="h-full">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/room/:roomId" element={<RoomPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
