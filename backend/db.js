const mongoose = require("mongoose");
const mongodbUri =
  process.env.MONGODB_URI ||
  "mongodb+srv://240173116011_db_user:0Priya123@cluster0.yqqkj4q.mongodb.net/inotebook?retryWrites=true&w=majority&appName=Cluster0";

const connectDB = async () => {
  try {
    await mongoose.connect(mongodbUri);
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error(
      "If you use MongoDB Atlas, set MONGODB_URI and URL-encode special chars in password (e.g. @ as %40).",
    );
    console.error("Error connecting to MongoDB:", error);
    process.exit(1); // Exit the process with an error code
  }
};

module.exports = connectDB;
