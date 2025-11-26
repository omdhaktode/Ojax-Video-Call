import "../App.css";
import { Link, useNavigate } from "react-router-dom";
function LandingPage() {
  const router = useNavigate();
  return (
    <div className="landingPageContainer">
      <nav>
        <div className="nav-header">
          <h2>Ojax Video Call</h2>
        </div>
        <div className="navlist">
          <p
            onClick={() => {
              router("/guest");
            }}
          >
            Join as Guest
          </p>
          <p
            onClick={() => {
              router("/auth");
            }}
          >
            Register
          </p>
          <div
            onClick={() => {
              router("/auth");
            }}
            className="btn"
            role="button"
          >
            Login
          </div>
        </div>
      </nav>

      <div className="landingMainContainer">
        <div className="content">
          <h1>
            <span style={{ color: "#FF9839" }}>Connect</span> with your loved
            Ones
          </h1>
          <p>Cover a distance by Ojax Video Call</p>
          <div role="button">
            <Link to={"/auth"}>Get Started</Link>
          </div>
        </div>
        <div className="mobile">
          <img src="/mobile.png" alt="Mobile" />
        </div>
      </div>
    </div>
  );
}

export default LandingPage;
