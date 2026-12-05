import mongoose, { Schema, models } from "mongoose";

export interface IUser {
  email: string;
  name: string;
  image: string;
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
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    image: { type: String, default: "" },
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
  },
  { timestamps: true }
);

// In development the model survives hot reloads; rebuild it when this schema has gained fields, or updates
// to the new fields (link, location) would be silently dropped until the server restarts.
if (models.User && !models.User.schema.path("location")) mongoose.deleteModel("User");

export const User = models.User || mongoose.model<IUser>("User", UserSchema);
