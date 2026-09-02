import { Request, Response } from "express";
import { sql } from "../db";
import { extractTask } from "../services/llmService";
import { AuthRequest } from "../middleware/authMiddleware";

export async function createAITask(req: AuthRequest, res: Response) {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    if (!req.user) {
      return res.status(401).json({
        error: "Non authentifié",
      });
    }

    const taskData = await extractTask(message);

    const tasks = await sql`
  INSERT INTO tasks (
    title,
    priority,
    category,
    due_date,
    estimated_minutes,
    user_id
  )
  VALUES (
    ${taskData.title},
    ${taskData.priority},
    ${taskData.category},
    ${taskData.dueDate},
    ${taskData.estimatedMinutes},
    ${req.user.userId}
  )
  RETURNING *
`;

    res.status(201).json(tasks[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to create task",
    });
  }
}

export async function getAllTasks(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: "Non authentifié",
      });
    }

    const tasks = await sql`
      SELECT * FROM tasks
      WHERE user_id = ${req.user.userId}
      ORDER BY task_id DESC
    `;

    res.status(200).json(tasks);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to fetch tasks",
    });
  }
}
export async function updateTask(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: "Non authentifié",
      });
    }

    const { id } = req.params;
    const { title, priority, category, completed, dueDate, estimatedMinutes } =
      req.body;

    const existing = await sql`
      SELECT * FROM tasks WHERE task_id = ${id}
    `;

    if (existing.length === 0) {
      return res.status(404).json({
        error: "Tâche introuvable",
      });
    }

    if (existing[0].user_id !== req.user.userId) {
      return res.status(403).json({
        error: "Accès refusé à cette tâche",
      });
    }

    const updated = await sql`
      UPDATE tasks
      SET
        title = COALESCE(${title}, title),
        priority = COALESCE(${priority}, priority),
        category = COALESCE(${category}, category),
        completed = COALESCE(${completed}, completed),
        due_date = COALESCE(${dueDate}, due_date),
        estimated_minutes = COALESCE(${estimatedMinutes}, estimated_minutes)        
      WHERE task_id = ${id}
      RETURNING *
    `;

    res.status(200).json(updated[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to update task",
    });
  }
}
export async function deleteTask(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: "Non authentifié",
      });
    }

    const { id } = req.params;

    const existing = await sql`
      SELECT * FROM tasks WHERE task_id = ${id}
    `;

    if (existing.length === 0) {
      return res.status(404).json({
        error: "Tâche introuvable",
      });
    }

    if (existing[0].user_id !== req.user.userId) {
      return res.status(403).json({
        error: "Accès refusé à cette tâche",
      });
    }

    await sql`
      DELETE FROM tasks WHERE task_id = ${id}
    `;

    res.status(200).json({ message: "Tâche supprimée" });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Failed to delete task",
    });
  }
}
