import { useNavigate } from "react-router-dom";
import withAuth from "../utils/withAuth";
import { useContext, useState } from "react";
import '../App.css'
import { Button, IconButton, TextField } from "@mui/material";
import RestoreIcon from '@mui/icons-material/Restore'
import { AuthContext } from "../contexts/AuthContext";
function Home() {
  let navigate = useNavigate();
  const [meetingCode, setMeetingCode] = useState("");
  const { addToUserHistory } = useContext(AuthContext);
  let handleJoinVideoCall = async () => {
    await addToUserHistory(meetingCode);
    navigate(`/${meetingCode}`);
  };

  return (
    <>
      <div className="navBar"> 
        <div style={{display : "flex", alignItems : "center"}}>
            <h2>Ojax Video Call</h2>
        </div>
        <div style={{display : "flex", alignItems : "center"}}>
            <IconButton onClick={() => {
                navigate("/history")
            }}>
                <RestoreIcon /> <p style={{fontSize : "1rem"}}>History</p>
            </IconButton>
            <Button onClick={() => {
                localStorage.removeItem("token");
                navigate('/auth')
            }}>Logout</Button>
        </div>
      </div>
      <div className="meetContainer">
        <div className="leftPanel">
            <div>
                <h2>
                    Providing Qaultiy Videon Call Just Like Qaulity Educatuion
                </h2>
                <div style={{display : "flex", gap : "10px"}}>
                <TextField onChange={e => setMeetingCode(e.target.value)} id="outlined-basic" label="Meeting Code" variant="outlined" />
                <Button onClick={handleJoinVideoCall} variant="contained">Join</Button>
                </div>
            </div>
        </div>
        <div className="rightPanel">
            <img srcSet="/call.png" alt="" width="50%"/>
        </div>
      </div>
    </>
  );
}

export default withAuth(Home);
