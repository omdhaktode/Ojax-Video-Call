import { useEffect, useRef, useState } from "react"; // import hooks
import Styles from '../styles/Video.module.css' // import css
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import { io } from "socket.io-client";   // use for client side 

import { getPaperUtilityClass } from "@mui/material/Paper";
import IconButton from "@mui/material/IconButton";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import CallEndIcon from "@mui/icons-material/CallEnd";
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff'  
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import Badge from "@mui/material/Badge";
import ChatIcon from '@mui/icons-material/Chat'
import { useNavigate } from "react-router-dom";

const server_url = "http://localhost:8080"; // backend server URL

var connections = {}; // store all peer connections
var pendingCandidates = {}; // queue ICE candidates until remote description is set

const peerConfigConnection = {
  // WebRTC STUN server config
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" }, // public Google STUN server
  ],
};

function Video() {
  var socketRef = useRef(); // socket connection reference
  let socketIdRef = useRef(); // current user's socket ID
  let localVideoRef = useRef(); // local video element reference

  let [videoAvailabel, setVideoAvailable] = useState(true); // camera available?
  let [audioAvailabel, setAudioAvailable] = useState(true); // mic available?

  let [video, setVideo] = useState([]); // local video stream
  let [audio, setAudio] = useState(); // local audio stream
  let [screen, setScreen] = useState(); // screen share stream

  let [showModel, setShowModel] = useState(true); // modal visibility
  let [screenAvailabel, setScreenAvailable] = useState(true); // screen share allowed?

  let [messages, setMessages] = useState([]); // all chat messages
  let [message, setMessage] = useState(""); // current message input
  let [newMessages, setNewMessages] = useState(3); // unread message count

  let [askForUserName, setAskForUsername] = useState(true); // ask username popup
  let [username, setUsername] = useState(""); // user's name

  const videoRef = useRef([]); // store all remote video refs
  let [videos, setVideos] = useState([]); // list of remote videos

  let routeTo = useNavigate();

  // display video
  const getPermission = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();

      const hasCamera = devices.some((d) => d.kind === "videoinput");
      const hasMic = devices.some((d) => d.kind === "audioinput");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: hasCamera,
        audio: hasMic,
      });

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      setVideoAvailable(hasCamera);
      setAudioAvailable(hasMic);

      window.localStream = stream;
    } catch (err) {
      console.log("Permission Err:", err);
    }
  };

  let getUserMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach(track => track.stop())
    } catch (error) {
      console.log(error)
    }
    window.localStream = stream;
    localVideoRef.current.srcObject = stream;

    for(let id in connections) {
      if(id === socketIdRef.current) continue;
      connections[id].addStream(window.localStream);
      connections[id].createOffer().then((description) => {
        connections[id].setLocalDescription(description)
        .then(() => { 
          socketRef.current.emit('signal', id, JSON.stringify({'sdp' : connections[id].localDescription}))
        }).catch((err) => console.log(err))
      })
    }

    stream.getTracks().forEach(track => track.onended = ()=>{
      setVideo(false);
      setAudio(false);
      try {
        let tracks= localVideoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop())
      } catch (e) {
        console.log(e)
      }
      //black silence implemented 
      let blackSlience = (...args) => new MediaStream([black(...args), silence()]);
      window.localStream = blackSlience();
      localVideoRef.current.srcObject = window.localStream;

      for(let id in connections) {
        connections[id].addStream(window.localStream)
        connections[id].createOffer().then((description) =>{
          connections[id].setLocalDescription(description)
          .then(() => {
            socketRef.current.emit('signal', id, JSON.stringify({'sdp': connections[id].localDescription}))
          }).catch((e) => console.log(e))
        })
      }
    })
  };  

  // blank audio
  let silence = () => {
    let ctx = new AudioContext()  
    let oscillator = ctx.createOscillator();
    let dst = oscillator.connect(ctx.createMediaStreamDestination());
    oscillator.start();
    ctx.resume();
    return Object.assign(dst.stream.getAudioTracks()[0], {enabled : false})  
  }

  // blank video
  let black = ({width = 640, height = 480} = {}) => {
    let canvas = Object.assign(document.createElement('canvas'), {width,height});
    canvas.getContext('2d').fillRect(0, 0, width, height);
    let stream = canvas.captureStream();
    return Object.assign(stream.getVideoTracks()[0], { enabled : false});
  }

  let getUserMedia = () => {
    if ((video && videoAvailabel) || (audio && audioAvailabel)) {
      navigator.mediaDevices
        .getUserMedia({ video: video, audio: audio })
        .then(getUserMediaSuccess)
        .then((stream) => {})
        .catch((e) => console.log(e));
    } else {
      try {
        let tracks = localVideoRef.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      } catch (e) {
        console.log(e);
      }
    }
  };

  useEffect(() => {
    getPermission();
  }, []);

  useEffect(() => {
    if (video !== undefined && audio !== undefined) {
      getUserMedia();
    }
  }, [audio, video]);
  
  // get message from server
  let gotMessageFromServer = (fromId, message) => {
    var signal = JSON.parse(message);
    if(fromId === socketIdRef.current) return;

    if(!connections[fromId]) connections[fromId] = new RTCPeerConnection(peerConfigConnection);

    if(signal.sdp) {
      connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp))
      .then(() => {
        // add queued ICE candidates now
        if(pendingCandidates[fromId]) {
          pendingCandidates[fromId].forEach(c => connections[fromId].addIceCandidate(c).catch(e => console.log(e)));
          delete pendingCandidates[fromId];
        }

        if(signal.sdp.type === 'offer') {
          connections[fromId].createAnswer().then((description) => {
            connections[fromId].setLocalDescription(description)
            .then(() => {
              socketRef.current.emit('signal', fromId, JSON.stringify({"sdp" : connections[fromId].localDescription}))
            }).catch(e => console.log(e))
          }).catch(e => console.log(e))
        }
      }).catch(e => console.log(e))
    }

    if(signal.ice) {
      const candidate = new RTCIceCandidate(signal.ice);
      if(connections[fromId].remoteDescription && connections[fromId].remoteDescription.type) {
        connections[fromId].addIceCandidate(candidate).catch(e => console.log(e));
      } else {
        if(!pendingCandidates[fromId]) pendingCandidates[fromId] = [];
        pendingCandidates[fromId].push(candidate);
      }
    }
  }

  // Add Message
  let addMessage = (data, sender, socketIdSender) => {
      setMessages((prevMessage) => [
        ...prevMessage, 
        {sender : sender, data : data}
      ]);
      if(socketIdSender !== socketIdRef.current) {
        setNewMessages((prevMessage) => prevMessage + 1)
      }
  }

  let connectToSocketServer = () => {
    socketRef.current = io.connect(server_url, { secure: false });
    socketRef.current.on('signal', gotMessageFromServer);
    socketRef.current.on("connect", () => {
      socketRef.current.emit("join-call", window.location.href);
      socketIdRef.current = socketRef.current.id;
      socketRef.current.on("chat-message", addMessage);
      socketRef.current.on("user-left",(id) => {
        setVideo((videos) => videos.filter((video) => video.socketID !== id))
      })

      socketRef.current.on("user-joined", (id, clients) => {
         clients.forEach((socketListId) => {
            connections[socketListId] = new RTCPeerConnection(peerConfigConnection);
            
            connections[socketListId].onicecandidate = (event) => {
              if(event.candidate !== null) {
                socketRef.current.emit('signal', socketListId, JSON.stringify({'ice' : event.candidate}))
              }
            }

            connections[socketListId].onaddstream = (event) => {
              let videoExists = videoRef.current.find((video) => video.socketID === socketListId);
              if(videoExists) {
                setVideo(video => {
                  const updateVideos = videos.map(video => 
                    video.socketID === socketListId ? {...video, stream : event.stream } : video
                    );
                    videoRef.current = updateVideos;
                    return updateVideos;
                })
              } else {
                let newVideo = {
                  socketId : socketListId,
                  stream : event.stream,
                  autoPlay : true,
                  playsinline : true
                }
                setVideos(videos => {
                  const updateVideos = [...videos, newVideo];
                  videoRef.current = updateVideos;
                  return updateVideos;
                })
              }
            }

            if(window.localStream !== undefined && window.localStream !== null ) {
              connections[socketListId].addStream(window.localStream);
            } else {
              let blackSlience = (...args) => new MediaStream([black(...args), silence()]);
              window.localStream = blackSlience();
              connections[socketListId].addStream(window.localStream);
            }
         })
         if(id === socketRef.current.id) {
          for(let id2 in connections) {
            if(id2 === socketRef.current) continue
            try {
              connections[id2].addStream(window.localStream)
            } catch(e) {}
            connections[id2].createOffer().then((description) => {
              connections[id2].setLocalDescription(description)
              .then(() => {
                socketRef.current.emit('signal', id2, JSON.stringify({'sdp' : connections[id2].localDescription}))
              })
              .catch(e => console.log(e))
            })
          }
         }
      })
    });
  };

  let getMedia = () => {
    connectToSocketServer();
  };

  let connect = () => {
    setAskForUsername(false);
    getMedia();
  };
   
  let handleVideo = () => {
    setVideo(!video)
  }

  let handleAudio = () => {
    setAudio(!audio)
  }

  let     getDisplayMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach(track => track.stop())
    } catch (error) {
      console.log(error)
    }
    window.localStream = stream;
    localVideoRef.current.srcObject = stream;

    for(let id in connections) {
      if(id === socketIdRef.current) continue;
      connections[id].addStream(window.localStream)
      connections[id].createOffer().then((description) => {
        connections[id].setLocalDescription(description)
        .then(()=> {
          socketRef.current.emit('signal', id, JSON.stringify({'sdp':connections[id].localDescription}))
        })
        .catch(e => console.log(e))
      })
    }
    stream.getTracks().forEach(track => track.onended = ()=>{
      setScreen(false)
      try {
        let tracks= localVideoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop())
      } catch (e) {
        console.log(e)
      }
      //black silence implemented 
      let blackSlience = (...args) => new MediaStream([black(...args), silence()]);
      window.localStream = blackSlience();
      localVideoRef.current.srcObject = window.localStream;
      getUserMedia()
    })
  }

  let getDisplayMedia = () => {
    if(screen) {
      if(navigator.mediaDevices.getDisplayMedia) {
        navigator.mediaDevices.getDisplayMedia({video:true, audio : true})
        .then(getDisplayMediaSuccess)
        .then((stream) => {})
        .catch((e) => console.log(e))
      }
    }
  }
  useEffect(() => {
    if(screen !== undefined) {
      getDisplayMedia();
    }
  }, [screen]);

  let handleScreen = () => {
    setScreen(!screen)
  }

  let sendMessage = () => {
    socketRef.current.emit("chat-message", message, username);
    setMessage("")
  }

  let handleCall = () => { 
    try {
      let tracks = localVideoRef.current.srcObject.getTracks();
      tracks.forEach((track) => track.stop())

    } catch (e) {
      console.log(e)
    }
    routeTo("/home")
  
  }

  return (
    <div>
      {askForUserName === true ? (
        <div>
          <h2>Enter into Lobby</h2>
          <TextField
            id="username"
            label="Username"
            variant="outlined"
            onChange={(e) => setUsername(e.target.value)}
          />
          <Button onClick={connect} variant="contained">
            Connect
          </Button>
          <div>
            <video ref={localVideoRef} autoPlay muted></video>
          </div>
        </div>
      ) : (
        <div className={Styles.meetVideoContainer}>
          {showModel ?           
          <div className={Styles.chatRoom}>
            <div className={Styles.chatContainer}>
              <h1>Chat</h1>
              <div className={Styles.chattingDisplay}>

                {messages.length > 0 ? messages.map((item,index) => (
                
                    <div key={index} style={{marginBottom:"10px"}}>
                      <p style={{fontWeight : "bold"}}>{item.sender}</p>
                      <p>{item.data}</p>
                    </div>
                )) : <p>No messages yet !</p>}
                
              </div>
              <div className={Styles.chatArea}>
                <TextField value={message} onChange={(e) => setMessage(e.target.value)} id="outlined-basic" label="Chat here" variant="outlined" />
                <Button onClick={sendMessage} variant="contained" className={Styles.btn}>Send</Button>
              </div>
            </div>

          </div> : <></> }

          <div className={Styles.buttonContainer}>
            <IconButton onClick={handleVideo} style={{color : "white"}}>
              {(video === true) ? <VideocamIcon/> : <VideocamOffIcon/>}
            </IconButton>
            <IconButton onClick={handleCall} style={{color : "red"}}>
              <CallEndIcon/>
            </IconButton>
            <IconButton onClick={handleAudio} style={{color : "white"}}>
              {(audio === true) ? <MicIcon/> : <MicOffIcon/>}
            </IconButton>
            {(screenAvailabel === true) ?
              <IconButton onClick={handleScreen} style={{color : "white"}}>
                {screen === true ? <ScreenShareIcon/> : <StopScreenShareIcon/>}
              </IconButton> : <></> 
            }
            <Badge badgeContent={newMessages} max={999} color='success'>
              <IconButton onClick={() => setShowModel(!showModel)} style={{color:"white"}}>
                <ChatIcon/>
              </IconButton>
            </Badge>
          </div>
          <video className={Styles.meetUserVideo} ref={localVideoRef} autoPlay muted></video>
          <div className={Styles.conferenceView}>
          {videos.map((video) => (
            <div key={video.socketId}>
              <video  className={Styles.conferenceVideo}
              data-socket={video.socketId}
              ref={ref => {
                if(ref && video.stream) {
                  ref.srcObject = video.stream;
                }
              }} autoPlay></video>
            </div>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default Video;
