import mongoose from "mongoose";
import { jsonTransform } from "./_transform";

const UserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    professionalTitle: { type: String, trim: true, maxlength: 120, default: "" },
    university: { type: String, trim: true, maxlength: 160, default: "" },
    department: { type: String, trim: true, maxlength: 160, default: "" },
    skills: { type: [String], default: [] },
    bio: { type: String, trim: true, maxlength: 2000, default: "" },
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
  },
  {
    timestamps: true,
    toJSON: {
      ...jsonTransform,
      transform(doc, ret) {
        jsonTransform.transform(doc, ret);
        delete ret.savedJobs;
        return ret;
      },
    },
  }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
