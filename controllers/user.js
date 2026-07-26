
const User = require("../models/user")
const {setUser} = require("../services/auth")
async function handleUserSignup(req , res){
    const{name , email , password} = req.body;
    await User.create({
        name,
        email,
        password,
    });
    return res.redirect("/")
}

async function handleUserLogin(req , res){
    const{ email , password} = req.body;
 const user = await User.findOne({email , password});
 if(!user){
    res.redirect("/login")
 }
   
   const token =  setUser(user)
    res.cookie("uid", token, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    sameSite: "lax",
});
    return res.redirect("/")
}

module.exports = {
    handleUserSignup,
    handleUserLogin,
}