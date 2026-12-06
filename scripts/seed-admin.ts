// scripts/seed-admin.ts
import { auth } from "../lib/auth"; // adjust path

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");

async function main() {
  const ctx = await auth.$context;
  const existing = await ctx.internalAdapter.findUserByEmail(email!);

  if (existing) {
    await ctx.internalAdapter.updateUser(existing.user.id, { role: "admin" });
    console.log("User already existed. Role set to admin.");
    return;
  }

  await auth.api.signUpEmail({
    body: { name: "Admin", email: email!, password: password!, role: "admin" },
  });
  console.log("Admin created:", email);
}

main().catch((e) => { console.error(e); process.exit(1); });