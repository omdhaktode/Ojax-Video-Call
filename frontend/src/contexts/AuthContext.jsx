import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import httpStatus from "http-status";
import axios from 'axios';

export const AuthContext = createContext({});

const client = axios.create({
  baseURL: "http://localhost:8080/api/v1/users",
});

export const AuthProvider = ({ children }) => {
  const authContext = useContext(AuthContext);
  const [userData, setUserData] = useState(authContext);
  const router = useNavigate();
  
  //Handling Registeration
  const handleRegister = async (name, username, password) => {
    try {
      let request = await client.post("/register", {
        name: name,
        username: username,
        password: password,
      });
      if (request.status === httpStatus.CREATED) {
        return request.data.message;
      }
    } catch (err) {
      throw err;
    }
  };
  //Handling Login
  const handleLogin = async (username, password) => {
    try {
        let request = await client.post("/login", {
            username : username,
            password : password
        })
        if(request.status === httpStatus.OK) {
            localStorage.setItem("token",request.data.token);
        }
    } catch (err) {
        throw err;
    }
  }
 
  //get History
  const getHistoryUser = async () => {
    try {
      let request = await client.get("/get_all_activity",{
        params : {
          token : localStorage.getItem('token')
        }
      });
      return request.data;
    } catch (error) {
      throw error;
    }
  }

  //add history
  const addToUserHistory =  async (meetingCode) => {
    try {
      let request = await client.post('/add_to_activity', {
        token : localStorage.getItem("token"),
        meeting_code : meetingCode
      });
      return request
    } catch (error) {
      throw error;
    }
  }

  const data = {
    userData,
    setUserData,
    addToUserHistory,
    getHistoryUser,
    handleRegister,
    handleLogin
  };
  return <AuthContext.Provider value={data}>{children}</AuthContext.Provider>;
};
