const {getUser} = require("../services/auth")

function checkForAuthorization(req,res,next){
    const authorizationTokenValue = req.cookies?.uid
    req.user = null
    if(!authorizationTokenValue) return next();
    const user = getUser(authorizationTokenValue)
    req.user = user
    return next();
}

function restrictTo(role = []){
    return function(req , res , next){
        if(!req.user) res.redirect("/login")
        if(!role.includes(req.user.role)) return res.end("Unauthorised")
        return next()
    }
}

module.exports = {
   checkForAuthorization,
   restrictTo,
}