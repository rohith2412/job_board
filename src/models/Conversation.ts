import mongoose, { Schema, models, type Types } from "mongoose";

// A private chat between two people. `pair` is both user ids, sorted and joined, so each pair has one chat.
export interface IConversation {
  pair: string;
  participants: Types.ObjectId[];
  lastMessage?: { text: string; sender: Types.ObjectId; at: Date };
  // When each participant last opened the chat, keyed by user id; newer messages from the other person are unread.
  lastRead: Map<string, Date>;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    pair: { type: String, required: true, unique: true },
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    lastMessage: {
      text: String,
      sender: { type: Schema.Types.ObjectId, ref: "User" },
      at: Date,
    },
    lastRead: { type: Map, of: Date, default: {} },
  },
  { timestamps: true }
);

ConversationSchema.index({ participants: 1, "lastMessage.at": -1 });

export const Conversation = models.Conversation || mongoose.model<IConversation>("Conversation", ConversationSchema);
