import { Router } from "express";
import {
  createAITask,
  getAllTasks,
  updateTask,
  deleteTask,
} from "../controllers/taskController";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

router.post("/ai", authMiddleware, createAITask);
router.get("/", authMiddleware, getAllTasks);
router.patch("/:id", authMiddleware, updateTask);
router.delete("/:id", authMiddleware, deleteTask);

export default router;
