import mongoose from "mongoose";
import { jsonTransform } from "./_transform";

export const APPLICATION_STATUSES = ["PENDING", "ACCEPTED", "REJECTED"];

// Candidate snapshot taken from the signed-in user at apply time.
const CandidateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    headline: { type: String, default: "" },
    email: { type: String, required: true },
    skills: { type: [String], default: [] },
  },
  { _id: false }
);

const ApplicationSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    candidate: { type: CandidateSchema, required: true },
    appliedAt: { type: Date, default: Date.now },
    coverLetter: { type: String, required: true, trim: true, maxlength: 5000 },
    resumeUrl: { type: String, trim: true, maxlength: 500, default: "" },
    status: { type: String, enum: APPLICATION_STATUSES, default: "PENDING" },
  },
  {
    timestamps: true,
    toJSON: {
      ...jsonTransform,
      transform(doc, ret) {
        jsonTransform.transform(doc, ret);
        ret.jobId = String(ret.jobId);
        delete ret.userId;
        return ret;
      },
    },
  }
);

// One application per user per job.
ApplicationSchema.index({ jobId: 1, userId: 1 }, { unique: true });

export default mongoose.models.Application || mongoose.model("Application", ApplicationSchema);
