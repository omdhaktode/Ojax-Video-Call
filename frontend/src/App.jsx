import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import Authentication from "./pages/Authentication";
import { AuthProvider } from "./contexts/AuthContext";
import Video from "./pages/Video";
import Home from "./pages/Home";
import History from "./pages/History";

function App() {
  console.log("App renderd");
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<Authentication />} />
          <Route path="/home" element={<Home/>} />
          <Route path="/history" element={<History/>} />
          <Route path="/:url" element={<Video/>}/>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
