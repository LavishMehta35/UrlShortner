const express = require("express")
const cookieParser = require("cookie-parser")
const app = express();
const PORT = 7003;

const URL = require("./models/url")
const {connectMongoDB} = require("./connect")
    
const {checkForAuthorization, restrictTo} = require("./middleware/auth")
const path = require("path")

const urlRoute = require("./routes/url")
const staticRoute = require("./routes/staticRouter")
const userRoute = require("./routes/user")

app.use(express.json())
app.use(express.urlencoded({extended: false}))
app.use(cookieParser())
app.use(checkForAuthorization)


app.use("/url" ,restrictTo(["NORMAL" , "ADMIN"]),urlRoute)
app.use("/" ,  staticRoute)
app.use("/user" , userRoute)


app.set("view engine" , "ejs")
app.set("views" , path.resolve("./views") )

app.get("/:shortId", async (req, res) => {


const shortId = req.params.shortId;


const entry = await URL.findOneAndUpdate(
    { shortId },
    {
        $push: {
            visitHistory: {
                timestamps: Date.now(),
            },
        },
    }
);



return res.redirect(entry.redirectURL);
});

connectMongoDB("mongodb://127.0.0.1:27017/urlShortner-app").then(()=>{
    console.log("mongoDB Connected")
})

app.listen(PORT , () => {
    console.log(`Server started at Port ${PORT}`)
})