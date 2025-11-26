import { useState, useContext } from "react"; 

import {
  Avatar,
  Button,
  CssBaseline,
  TextField,
  Paper,
  Box,
  Grid,
  Snackbar,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { AuthContext } from "../contexts/AuthContext";


export default function Authentication() {
  const [ username, setUsername ] = useState("");
  const [ password, setPassword ] = useState("");
  const [ name, setName ] = useState("");
  const [ formState, setFormState ] = useState(0);
  const [ message, setMessage ] = useState();
  const [ open, setOpen ] = useState(false);
  const [ error, setError ] = useState();
  const { handleRegister, handleLogin } = useContext(AuthContext);

  let handleAuth = async () => {
    try {
      if(formState === 0) {
        let result = await handleLogin(username, password);
      }
      if(formState === 1) { 
        console.log("I am Clicked")
        let result = await handleRegister(name,username,password);
        console.log(result);
        setUsername("")
        setMessage(result);
        setOpen(true);
        setError("");
        setFormState(0);
        setPassword("")  
      }
    } catch (error) {
       console.log(error)
       let message = (error.response.data.message);
       setError(message);
    }
  }
  return (
    <Grid container component="main" sx={{ height: "80vh" }} className="gridStyle">
      <CssBaseline />

      {/* Right Login Form Section */}
      <Grid item xs={12} sm={8} md={5} component={Paper} elevation={6} square>
        <Box
          sx={{
            my: 8,
            mx: 4,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <Avatar sx={{ m: 1, bgcolor: "secondary.main" }}>
            <LockOutlinedIcon />
          </Avatar>
          <div>
            <Button variant={formState === 0 ? "contained" : ""} onClick={() => {setFormState(0)}}>Login</Button>
            <Button variant={formState === 1 ? "contained" : ""} onClick={() => {setFormState(1)}}>Register</Button>
          </div>
          <Box component="form" noValidate sx={{ mt: 1 }}>

            {formState === 1 ? 
            <TextField
              margin="normal"
              required
              fullWidth
              id="name"
              label="Full Name"
              name="name"
              value={name}
              autoFocus
              onChange={(e) => setName(e.target.value)}
            /> : <></>}
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password" 
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p style={{color : "red"}}>{error}</p>
            <Button
              type="button"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              onClick={handleAuth}
            >
             {formState === 0 ? "Login" : "Register"}
            </Button>
          </Box>
        </Box>
      </Grid>
      <Snackbar open={open} autoHideDuration={1000} message={message}/>
    </Grid>
  );
}
