import bcrypt from "bcryptjs";
import { connectDB, disconnectDB } from "../config/db";
import { User, type UserRole } from "../models/user.model";

type SeedUser = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
};

const SEED_USERS: SeedUser[] = [
  {
    email: "admin@example.com",
    password: "admin@123",
    name: "Admin",
    role: "admin",
  },
];

async function seedUser(user: SeedUser) {
  const email = user.email.toLowerCase();
  const passwordHash = await bcrypt.hash(user.password, 10);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.name = user.name;
    existing.role = user.role;
    existing.isActive = true;
    await existing.save();
    console.log(`[seed] updated existing ${user.role}: ${email}`);
  } else {
    await User.create({
      email,
      passwordHash,
      name: user.name,
      role: user.role,
      isActive: true,
    });
    console.log(`[seed] created ${user.role}: ${email}`);
  }
}

async function main() {
  await connectDB();
  try {
    for (const user of SEED_USERS) {
      await seedUser(user);
    }
    console.log("[seed] done");
  } catch (err) {
    console.error("[seed] failed", err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

void main();
