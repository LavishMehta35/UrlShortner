const express = require("express")
const router = express.Router();
const {handleGenerateNewShortUrl,
    handleVisitHistory
} = require("../controllers/url")

router.post("/" , handleGenerateNewShortUrl )

router.get("/analytics/:shortId" , handleVisitHistory )

module.exports = router;