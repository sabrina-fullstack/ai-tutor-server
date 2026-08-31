import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { sql } from "../db";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email et mot de passe requis" });
    }

    if (typeof email !== "string" || typeof password !== "string") {
      return res
        .status(400)
        .json({
          error: "Email et mot de passe doivent être des chaînes de caractères",
        });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "Format d'email invalide" });
    }

    const rows = await sql`
      SELECT user_id, user_name, email, password, role
      FROM users
      WHERE email = ${email}
    `;

    if (rows.length === 0) {
      return res.status(401).json({ error: "Identifiants invalides" });
    }

    const user = rows[0];

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: "Identifiants invalides" });
    }

    const token = jwt.sign(
      { userId: user.user_id, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" },
    );

    return res.status(200).json({
      token,
      user: {
        id: user.user_id,
        name: user.user_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Erreur login:", error);
    return res.status(500).json({ error: "Erreur serveur" });
  }
};

export const register = async (req: Request, res: Response) => {
  try {
    const { user_name, email, password } = req.body;

    if (!user_name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Nom, email et mot de passe requis" });
    }

    if (
      typeof user_name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res
        .status(400)
        .json({
          error: "Tous les champs doivent être des chaînes de caractères",
        });
    }

    if (user_name.trim().length < 2) {
      return res
        .status(400)
        .json({ error: "Le nom doit contenir au moins 2 caractères" });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "Format d'email invalide" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Le mot de passe doit contenir au moins 6 caractères" });
    }

    const existing = await sql`
      SELECT user_id FROM users WHERE email = ${email}
    `;

    if (existing.length > 0) {
      return res
        .status(409)
        .json({ error: "Un compte existe déjà avec cet email" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const rows = await sql`
      INSERT INTO users (user_name, email, password, role)
      VALUES (${user_name.trim()}, ${email}, ${hashedPassword}, 'user')
      RETURNING user_id, user_name, email, role
    `;

    const newUser = rows[0];

    const token = jwt.sign(
      { userId: newUser.user_id, role: newUser.role },
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" },
    );

    return res.status(201).json({
      token,
      user: {
        id: newUser.user_id,
        name: newUser.user_name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error("Erreur register:", error);
    return res.status(500).json({ error: "Erreur serveur" });
  }
};
