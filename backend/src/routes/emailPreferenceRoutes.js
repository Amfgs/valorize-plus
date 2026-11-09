const express = require("express");
const emailPreferenceController = require("../controllers/emailPreferenceController");

const router = express.Router();

router.use("/unsubscribe", (req, res, next) => {
  res.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  res.set("Referrer-Policy", "no-referrer");
  next();
});
router.get("/unsubscribe", emailPreferenceController.showUnsubscribe);
router.post(
  "/unsubscribe",
  express.urlencoded({ extended: false, limit: "4kb" }),
  emailPreferenceController.unsubscribe
);

module.exports = router;
