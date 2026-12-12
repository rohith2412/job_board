import mongoose, { Schema, models } from "mongoose";

export interface IUser {
  email: string;
  name: string;
  image: string;
  realPhoto: boolean;
  bio?: string;
  link?: string;
  location?: string;
  password?: string;
  region?: string;
  lastLoginCity?: string;
  lastLoginCountry?: string;
  lastLoginRegion?: string;
  emailConsent?: boolean;
  unsubscribeToken?: string;
  postEmailsOff?: boolean;
  signupSource?: "feed" | "jobs";
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    image: { type: String, default: "" },
    // True when the profile picture is a real photo or picture of their own: an upload, or a Google photo
    // that isn't Google's generated letter avatar. The For you feed ranks these people's posts higher.
    // Kept up to date at sign-in and when they change their photo; Reblet's own accounts are always false.
    realPhoto: { type: Boolean, default: false },
    // Short public line shown on the user's feed profile.
    bio: { type: String, default: "", maxlength: 160 },
    // A website or portfolio link and a free-text location, shown on the feed profile.
    link: { type: String, default: "", maxlength: 200 },
    location: { type: String, default: "", maxlength: 60 },
    password: { type: String },
    region: { type: String, default: "" },
    lastLoginCity: { type: String, default: "" },
    lastLoginCountry: { type: String, default: "" },
    lastLoginRegion: { type: String, default: "" },
    emailConsent: { type: Boolean, default: false },
    unsubscribeToken: { type: String, default: "" },
    // Set from /unsubscribe/emails: they asked to stop the "someone posted on Reblet" emails sent from the admin's Gmail.
    postEmailsOff: { type: Boolean, default: false },
    // Where they signed up: the community feed or the job board. Missing for accounts made before this was recorded.
    signupSource: { type: String, enum: ["feed", "jobs"] },
  },
  { timestamps: true }
);

// In development the model survives hot reloads; rebuild it when this schema has gained fields, or updates
// to the new fields (such as postEmailsOff) would be silently dropped until the server restarts.
if (models.User && !models.User.schema.path("postEmailsOff")) mongoose.deleteModel("User");

export const User = models.User || mongoose.model<IUser>("User", UserSchema);
