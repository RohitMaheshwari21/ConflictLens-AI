import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
// Pin callbacks to the deployment hostname supplied by Vercel.
if (
  process.env.VERCEL_ENV === "preview" &&
  process.env.VERCEL_URL &&
  /^[a-z0-9-]+\.vercel\.app$/.test(process.env.VERCEL_URL)
) {
  process.env.AUTH_URL = "https://" + process.env.VERCEL_URL;
  process.env.MCP_SERVER_URL = process.env.AUTH_URL + "/api/mcp";
}
export function mode() {
  if (!process.env.APP_MODE || process.env.APP_MODE === "demo") return "demo";
  if (
    process.env.APP_MODE !== "protected" ||
    ![
      "AUTH_URL",
      "AUTH_SECRET",
      "AUTH_GOOGLE_ID",
      "AUTH_GOOGLE_SECRET",
      "DATABASE_URL",
    ].every((k) => process.env[k]) ||
    process.env.AUTH_SECRET!.length < 32
  )
    return "disabled";
  return "protected";
}
export const { auth, handlers, signIn } = NextAuth({
  providers: [Google],
  logger: {
    error(error) {
      console.error("Auth.js", error.name);
    },
  },
  session: { strategy: "jwt", maxAge: 3600 },
  callbacks: {
    signIn: async ({ account, profile }) =>
      mode() === "protected" &&
      account?.provider === "google" &&
      profile?.email_verified === true,
    jwt: ({ token, account }) => {
      if (account) token.sub = account.providerAccountId;
      return token;
    },
    session: ({ session, token }) => {
      session.user.id = token.sub!;
      return session;
    },
  },
});
