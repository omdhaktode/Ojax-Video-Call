import { User } from "../models/user.model.js";
import httpStatus from "http-status";
import bycrypt, { hash } from "bcryptjs";
import crypto from 'crypto';
import { Meeting } from "../models/meeting.model.js";
// login User 
const login =  async (req,res) => {
    const { username, password } = req.body;
    if(!username || !password) {
        res.status(400).json({message : "Please provide crenditials"})
    }
    try{
        const user = await User.findOne({username});
        if(!user) {
            return res.status(httpStatus.NOT_FOUND).json({ message : "User not found"});
        }
        let isPassword = await bycrypt.compare(password,user.password);

        if(isPassword) {
            let token = crypto.randomBytes(20).toString("hex"); // creates a random hexadecimal string of 20 bytes.
            user.token = token;
            await user.save();
            return res.status(httpStatus.OK).json({token : token});
        } else {
          return res.status(httpStatus.UNAUTHORIZED).json({message : "Invalid Username or Password"})
        }
    } catch (e) {
        return res.status(500).json({message : `Something went wrong ${e}`})
    }
}

// Register User
const register = async (req, res) => {
  const { name, username, password } = req.body;
  try {
    const exisitingUser = await User.findOne({ username });
    if (exisitingUser) {
      return res
        .status(httpStatus.FOUND)
        .json({ message: "User already exist" });
    } 
    const hashPassword = await bycrypt.hash(password, 10);
    const newUser = new User({
      name: name,
      username: username,
      password: hashPassword,
    });
    await newUser.save();
    res.status(httpStatus.CREATED).json({ message: "User Registered" });
  } catch(e) {
    res.json({message : `Something went wrong ${e}`})
  }
};

const getUserHistory = async (req,res) => {
  const { token } = req.query;
  try {
    const user = await User.findOne({token : token});
    const meetings = await Meeting.find({user_id : user.username});
    res.json(meetings)

  } catch (e) {
    res.json({message: `Something went wrong ${e}`})
  }
}

const addToHistory = async (req, res) => {
  const { token, meeting_code} = req.body;
  try {
    const user = await User.findOne({token : token });
    const newMeeting = new Meeting({
      user_id : user.username,
      meetingCode : meeting_code
    })
    await newMeeting.save();
    res.status(httpStatus.CREATED).json({message : "Added code to history"})
  } catch (error) {
    res.json({message : `Something went wrong ${error}`})
  }
}  
export { login, register, getUserHistory, addToHistory}; 