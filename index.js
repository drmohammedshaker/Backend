const port = 4469;
const express = require("express");
const app = express();
const moongose = require("mongoose");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const cors = require("cors");
const { type } = require("os");
const { default: mongoose } = require("mongoose");
const { error } = require("console");

app.use(express.json());
app.use(cors());

//Database connection with MongoDb
moongose.connect(
  "mongodb+srv://dr_mohammedshaker:515925asdA@cluster0.izv6blz.mongodb.net/SUITZ"
);

//API creation

app.get("/", (req, res) => {
  res.send("Express app is running");
});

// Image storage

const storage = multer.diskStorage({
  destination: "./upload/images",
  filename: (req, file, cb) => {
    return cb(
      null,
      `${file.fieldname}_${Date.now()}${path.extname(file.originalname)}`
    );
  },
});

const upload = multer({ storage: storage });

// creating upload endpoint

app.use("/images", express.static("upload/images"));

app.post("/upload", upload.single("product"), (req, res) => {
  res.json({
    success: 1,
    image_url: `http://localhost:${port}/images/${req.file.filename}`,
  });
});

// Schema for creating products

const Product = moongose.model("Product", {
  id: {
    type: Number,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  image: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  newPrice: {
    type: Number,
    required: true,
  },
  oldPrice: {
    type: Number,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  available: {
    type: Boolean,
    default: true,
  },
});

app.post("/addproduct", async (req, res) => {
  let products = await Product.find({});
  let id;
  if (products.length > 0) {
    let lastProductArray = products.slice(-1);
    let lastProduct = lastProductArray[0];
    id = lastProduct.id + 1;
  } else {
    id = 0;
  }
  const product = new Product({
    id: id,
    name: req.body.name,
    image: req.body.image,
    category: req.body.category,
    newPrice: req.body.newPrice,
    oldPrice: req.body.oldPrice,
    description: req.body.description,
  });
  console.log(product);
  console.log("BODY:", req.body);

  await product.save();
  console.log("Saved");
  res.json({
    success: true,
    name: req.body.name,
  });
});

// API for removing product

app.post("/removeproduct", async (req, res) => {
  await Product.findOneAndDelete({
    id: req.body.id,
  });
  console.log("removed");
  res.json({
    success: true,
    name: req.body.name,
  });
});

// Schema for user creation

const users = mongoose.model("users", {
  name: {
    type: String,
  },
  email: {
    type: String,
    unique: true,
  },
  password: {
    type: String,
  },

  cartData: {
    type: Object,
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

// API for registering the users

app.post("/signup", async (req, res) => {
  let check = await users.findOne({ email: req.body.email });
  if (check) {
    return res.status(400).json({
      success: false,
      errors: "exsisiting user found with the same email id",
    });
  }
  let cart = {};
  for (let i = 0; i < 300; i++) {
    cart[i] = 0;
  }
  const user = new users({
    name: req.body.username,
    email: req.body.email,
    password: req.body.password,
    cartData: cart,
  });

  await user.save();

  const data = {
    user: {
      id: user.id,
    },
  };
  const token = jwt.sign(data, "secret_ecom");
  res.json({ success: true, token });
});

// API for user login

app.post("/login", async (req, res) => {
  let user = await users.findOne({ email: req.body.email });
  if (user) {
    const passCompare = req.body.password === user.password;
    if (passCompare) {
      const data = {
        user: {
          id: user.id,
        },
      };
      const token = jwt.sign(data, "secret_ecom");
      res.json({ success: true, token });
    } else {
      res.json({ success: false, errors: "Wrong password" });
    }
  } else {
    res.json({ success: false, errors: "Wrong email Id" });
  }
});

// API for newcollections

app.get("/newcollections", async (req, res) => {
  let products = await Product.find({});
  let newcollections = products.slice(1).slice(-8);
  console.log("new collection fetched");
  res.send(newcollections);
});

// API for popular

app.get("/popular", async (req, res) => {
  let products = await Product.find({ category: "men" });
  let popular = products.slice(0, 4);
  console.log("Popular fetched");
  res.send(popular);
});

// API for all products

app.get("/allproducts", async (req, res) => {
  let products = await Product.find({});
  console.log("All products fetched");
  res.send(products);
});

// middleware to fetch user

const fetchUser = async (req, res, next) => {
  const token = req.header("authToken");
  if (!token) {
    return res
      .status(401)
      .send({ errors: "Please authenticate using valid token" });
  } else {
    try {
      const data = jwt.verify(token, "secret_ecom");
      req.user = data.user;
      next();
    } catch (error) {
      return res
        .status(401)
        .send({ errors: "Please authenticate using a vaild token" });
    }
  }
};

// API for adding products to cartdata

app.post("/addtocart", fetchUser, async (req, res) => {
  console.log(req.body, req.user);

  let userData = await users.findOne({ _id: req.user.id });
  userData.cartData[req.body.itemId] += 1;
  await users.findByIdAndUpdate(
    { _id: req.user.id },
    { cartData: userData.cartData }
  );
  res.send("Added");
});

app.listen(port, (error) => {
  if (!error) console.log(`Server run on ${port}`);
  else {
    console.log("Error :" + error);
  }
});
