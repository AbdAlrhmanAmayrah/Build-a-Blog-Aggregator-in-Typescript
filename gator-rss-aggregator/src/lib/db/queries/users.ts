import { db } from "../index.js";
import { users } from "../schema.js";
import { eq } from "drizzle-orm";

export async function createUser(name: string) {
  try {
    const [result] = await db.insert(users).values({ name }).returning();
    return result;
  } catch (error: any) {
    throw new Error(`User '${name}' already exists`);
  }
}

export async function getUserByName(name: string) {
  try {
    const [user] = await db.select()
      .from(users)
      .where(eq(users.name, name));
    
    return user || null;
  } catch (error: any) {
    return null;
  }
}

export async function getCurrentUser(userName: string) {
  try {
    const [user] = await db.select()
      .from(users)
      .where(eq(users.name, userName));
    
    return user || null;
  } catch (error: any) {
    return null;
  }
}

export async function resetUsers() {
  await db.delete(users);
}

export async function getUsers() {
  const allUsers = await db.select().from(users).orderBy(users.name);
  return allUsers;
}
