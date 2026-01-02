import { Role } from "@prisma/client";

console.log("Available Roles in Prisma Client:");
console.log("==================================");
const roles = Object.values(Role);
roles.forEach((role, index) => {
  console.log(`${index + 1}. ${role}`);
});
console.log("\nTotal roles:", roles.length);
console.log("\nIf you see only ADMIN and CLIENT, Prisma Client needs regeneration!");
console.log("Run: npx prisma generate");

