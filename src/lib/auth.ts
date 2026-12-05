import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "./mongodb";
import { User } from "@/models/User";
import { resolveImage } from "@/lib/avatars";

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
        await User.findOneAndUpdate(
          { email: user.email },
          {
            email: user.email,
            name: user.name,
            ...(keepPhoto ? {} : { image: user.image }),
          },
          { upsert: true, new: true }
        );
      }
      return true;
    },
    async jwt({ token, trigger }) {
      // Read the saved photo at sign-in too, so a chosen avatar shows instead of the provider's photo.
      if (trigger === "update" || trigger === "signIn" || trigger === "signUp") {
        await connectDB();
        const dbUser = await User.findOne({ email: token.email }).lean();
        if (dbUser) {
          token.name = (dbUser as any).name;
          token.picture = (dbUser as any).image;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
        session.user.name = token.name as string;
        session.user.image = resolveImage(token.picture as string);
      }
      return session;
    },
  },
};
