import express from "express";
import chatRoutes from "./routes/chatRoutes";
import cors from "cors";
import userRoutes from "./routes/userRoutes";
import taskRoutes from "./routes/taskRoutes";
const app = express();

app.use(cors());
app.use(express.json());
app.use(chatRoutes);
app.use("/users", userRoutes);
app.use("/api/tasks", taskRoutes);
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export default app;
