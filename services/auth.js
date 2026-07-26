// const sessionIdtoUserMap = new Map();

// function setUser(id , user){
//     sessionIdtoUserMap.set(id , user);
// }

// function getUser(id){
//     return sessionIdtoUserMap.get(id);
// }

// module.exports = {
//     setUser,
//     getUser,
// }

const jwt = require("jsonwebtoken")
const secert = "lavish@3243$34%"

function setUser(user){
   return jwt.sign({
    id : user._id,
    email : user.email,
    role : user.role,
   } ,secert)
}

function getUser(token){
    if(!token) return null
    try {
          return jwt.verify(token , secert);
    } catch (error) {
        return null;
    }
  
}

module.exports = {
    setUser,
    getUser,
}


