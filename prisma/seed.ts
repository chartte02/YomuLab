import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const password = process.env.ADMIN_PASSWORD ?? "Admin123!";
  await db.user.upsert({
    where: { username: "admin" },
    update: {
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
    },
    create: {
      username: "admin",
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
    },
  });
  console.log("YomuLab database is ready. Local admin account: admin");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
