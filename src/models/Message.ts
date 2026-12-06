import mongoose, { Schema, models, type Types } from "mongoose";

export const MESSAGE_TEXT_MAX = 1000;

// One message in a private chat.
export interface IMessage {
  conversation: Types.ObjectId;
  sender: Types.ObjectId;
  text: string;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: MESSAGE_TEXT_MAX },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

MessageSchema.index({ conversation: 1, _id: -1 });
MessageSchema.index({ sender: 1, createdAt: -1 });

export const Message = models.Message || mongoose.model<IMessage>("Message", MessageSchema);
