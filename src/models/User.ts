import mongoose, { Schema, models } from "mongoose";

export interface IUser {
  email: string;
  name: string;
  image: string;
  bio?: string;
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

export const User = models.User || mongoose.model<IUser>("User", UserSchema);
