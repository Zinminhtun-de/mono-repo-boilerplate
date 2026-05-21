import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { env } from "../config/env";
import { User, USER_ROLES, type UserRole } from "../models/user.model";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(1).max(80).optional(),
  role: z.enum(USER_ROLES).optional(),
});

function signToken(payload: { sub: string; email: string; role: UserRole }) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

function publicUser(doc: {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}) {
  return {
    id: doc.id,
    email: doc.email,
    name: doc.name,
    role: doc.role,
    isActive: doc.isActive,
  };
}

authRouter.post("/login", async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid credentials",
      issues: parsed.error.flatten().fieldErrors,
    });
  }
  const { email, password } = parsed.data;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !user.isActive) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const token = signToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
  });

  return res.json({
    token,
    user: publicUser({
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      isActive: user.isActive,
    }),
  });
});

authRouter.post("/register", async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid request",
      issues: parsed.error.flatten().fieldErrors,
    });
  }
  const { email, password, name, role } = parsed.data;
  const normalized = email.toLowerCase();

  const existing = await User.findOne({ email: normalized });
  if (existing) {
    return res.status(409).json({ error: "Email already registered" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await User.create({
    email: normalized,
    passwordHash,
    name: name ?? "",
    role: role ?? "staff",
    isActive: true,
  });

  const token = signToken({
    sub: String(created._id),
    email: created.email,
    role: created.role,
  });

  return res.status(201).json({
    token,
    user: publicUser({
      id: String(created._id),
      email: created.email,
      name: created.name,
      role: created.role,
      isActive: created.isActive,
    }),
  });
});
