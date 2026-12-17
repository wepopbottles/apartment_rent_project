import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layout/MainLayout";
import { AuthProvider } from "./context/AuthContext";
import MessagesPage from "./pages/MessagesPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import FavoritesPage from "./pages/FavoritesPage";
import ChatPage from "./pages/ChatPage";
import ProtectedRoute from "./components/ProtectedRoute";
import ApartmentPage from "./pages/ApartmentPage";
import MyApartmentsPage from "./pages/MyApartmentsPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CreateApartmentPage from "./pages/CreateApartmentPage";


function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/my-apartments"
              element={
                <ProtectedRoute>
                  <MyApartmentsPage />
                </ProtectedRoute>
              }
            />

            

            <Route
              path="/favorites"
              element={
                <ProtectedRoute>
                  <FavoritesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/chat/:id"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />

            <Route path="/messages" element={<MessagesPage />} />

            <Route path="/apartment/:id" element={<ApartmentPage />} />

            <Route path="/login" element={<LoginPage />} />
            
            <Route path="/create-apartment" element={<CreateApartmentPage />} />

            <Route path="/register" element={<RegisterPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
