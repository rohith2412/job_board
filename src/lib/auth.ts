import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "./mongodb";
import { User } from "@/models/User";
import { resolveImage } from "@/lib/avatars";
import { cookies } from "next/headers";
import { after } from "next/server";
import { hasRealPhoto } from "@/lib/photo-check";
import { signupSourceOf } from "@/lib/signup-source";

// How often a signed-in session re-reads the user's name and photo from the database.
const PROFILE_REFRESH_MS = 5 * 60 * 1000;

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        await connectDB();
        const user = await User.findOne({ email: credentials.email }).lean();
        if (!user || !(user as any).password) return null;

        const isValid = await bcrypt.compare(
          credentials.password,
          (user as any).password
        );
        if (!isValid) return null;

        return {
          id: (user as any)._id.toString(),
          email: (user as any).email,
          name: (user as any).name,
          image: (user as any).image || "",
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        await connectDB();
        // A photo the user chose (a built-in avatar or an upload) wins over their Google photo,
        // so only an empty or Google-hosted photo is refreshed at sign-in.
        const existing = (await User.findOne({ email: user.email }).select("image").lean()) as { image?: string } | null;
        const keepPhoto = Boolean(existing?.image) && !/googleusercontent\.com/.test(existing?.image ?? "");
        // A new account remembers where sign-in started (the page NextAuth will return to): the feed or the jobs.
        let returnTo: string | undefined;
        try {
          const jar = await cookies();
          returnTo = (jar.get("__Secure-next-auth.callback-url") ?? jar.get("next-auth.callback-url"))?.value;
        } catch {}
        await User.findOneAndUpdate(
          { email: user.email },
          {
            $set: { email: user.email, name: user.name, ...(keepPhoto ? {} : { image: user.image }) },
            $setOnInsert: { signupSource: signupSourceOf(returnTo) },
          },
          { upsert: true, new: true }
        );
        // Whether the Google photo is a real one is checked after sign-in finishes, so it adds no wait.
        // (Reblet's own accounts never sign in with Google, so they stay unflagged.)
        if (!keepPhoto && user.email) {
          const email = user.email;
          after(async () => {
            const real = await hasRealPhoto(user.image);
            if (real !== null) await User.updateOne({ email }, { $set: { realPhoto: real } });
          });
        }
      }
      return true;
    },
    async jwt({ token, trigger, account }) {
      // Auto apply is only for people who signed in with Google. Sessions from before this was kept don't say: an
      // account without a password can only be Google's.
      if (account) token.google = account.provider === "google";
      else if (token.google === undefined) {
        await connectDB();
        token.google = Boolean(await User.exists({ email: token.email, password: { $in: [null, ""] } }));
      }
      // The name and photo come from the database, not the Google account, so a chosen avatar or upload
      // shows everywhere. They're re-read at sign-in, on update(), and every few minutes, so a change made
      // on another device (or before this session started) shows up without signing out.
      const stale = Date.now() - Number(token.profileCheckedAt ?? 0) > PROFILE_REFRESH_MS;
      if (trigger === "update" || trigger === "signIn" || trigger === "signUp" || stale) {
        await connectDB();
        const dbUser = (await User.findOne({ email: token.email }).select("name image").lean()) as { name?: string; image?: string } | null;
        if (dbUser) {
          if (dbUser.name) token.name = dbUser.name;
          token.picture = dbUser.image ?? token.picture;
        }
        token.profileCheckedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
        session.user.google = token.google === true;
        session.user.name = token.name as string;
        session.user.image = resolveImage(token.picture as string);
      }
      return session;
    },
  },
};
