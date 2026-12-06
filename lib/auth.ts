import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import Database from "better-sqlite3";

export const auth = betterAuth({
  appName: "Agri-Connect JA", // shows up as the issuer in authenticator apps
  database: new Database("./sqlite.db"),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: { type: "string", required: true },
      phone: { type: "string", required: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const allowAdmin = process.env.ALLOW_ADMIN_SEED === "1";
          if (user.role === "admin" && !allowAdmin) {
            throw new APIError("BAD_REQUEST", { message: "Invalid role" });
          }
          return { data: user };
        },
      },
    },
  },
  plugins: [
    twoFactor(),
    nextCookies(), 
  ],
});