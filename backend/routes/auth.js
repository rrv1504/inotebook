const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { body, validationResult } = require("express-validator");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = "RoshniIsAStudent";
// Route 1: Create a User using: POST "/api/auth/createuser". No login required
router.post(
  "/createuser",
  [
    body("name", "Name must be at least 3 characters long").isLength({
      min: 3,
    }),
    body("email", "Enter a valid email").isEmail(),
    body("password", "Password must be at least 5 characters long").isLength({
      min: 5,
    }),
  ],
  async (req, res) => {
    try {
      const { name, email, password } = req.body;
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      if (!name || !email || !password) {
        return res.status(400).json({ error: "Please fill all the fields" });
      } else if (password.length < 5) {
        return res
          .status(400)
          .json({ error: "Password must be at least 5 characters long" });
      } else if (!/\S+@\S+\.\S+/.test(email)) {
        return res.status(400).json({ error: "Please enter a valid email" });
      } else if (name.length < 3) {
        return res
          .status(400)
          .json({ error: "Name must be at least 3 characters long" });
      }

      const salt = await bcrypt.genSalt(10);
      const secPass = await bcrypt.hash(password, salt);

      let user = await User.findOne({ email });
      if (user) {
        return res
          .status(400)
          .json({ error: "User with this email already exists" });
      }
      user = new User({
        name,
        email,
        password: secPass,
      });
      await user.save();

      const data = {
        user: {
          id: user.id,
        },
      };
      const authToken = jwt.sign(data, JWT_SECRET);
      res.json({ authToken });
    } catch (error) {
      console.error(error.message);
      res.status(500).send("Internal Server Error");
    }
  },
);

router.post("/login", async (req, res) => {
  if (req.body.email === "" || req.body.password === "") {
    return res.status(400).json({ error: "Please fill all the fields" });
  } else if (req.body.password.length < 5) {
    return res
      .status(400)
      .json({ error: "Password must be at least 5 characters long" });
  } else if (!/\S+@\S+\.\S+/.test(req.body.email)) {
    return res.status(400).json({ error: "Please enter a valid email" });
  }

  try {
    const { email, password } = req.body;
    let user = await User.findOne({ email });
    if (!user) {
      return res
        .status(400)
        .json({ error: "Please try to login with correct credentials" });
    }

    const passwordCompare = await bcrypt.compare(password, user.password);
    if (!passwordCompare) {
      return res
        .status(400)
        .json({ error: "Please try to login with correct credentials" });
    }

    const data = {
      user: {
        id: user.id,
      },
    };
    const authToken = jwt.sign(data, JWT_SECRET);
    res.json({ authToken });
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Internal Server Error");
  }
});


router.get("/getuser", async (req, res) => {
  try {
    const token = req.header("auth-token");
    if (!token) {
      return res.status(401).json({ error: "Please authenticate using a valid token" });
    }
    const data = jwt.verify(token, JWT_SECRET);
    const userId = data.user.id;
    const user = await User.findById(userId).select("-password");
    //don't send ID and password to frontend, only send name and email.
    const { name, email } = user; 
    res.json({ name, email });
    res.end();
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Internal Server Error");
  }
});

module.exports = router;
