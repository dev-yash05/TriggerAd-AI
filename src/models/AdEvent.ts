import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAdEvent extends Document {
  campaignId: mongoose.Types.ObjectId;
  city: string;
  type: "impression" | "click";
  creativeCacheHit: boolean;
  signalCacheHit: boolean;
  latencyMs: number;
  signalSnapshot: {
    tempC: number;
    aqi: number;
    condition: string;
  };
  createdAt: Date;
}

const AdEventSchema = new Schema<IAdEvent>(
  {
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
    },
    city: { type: String, required: true, lowercase: true },
    type: { type: String, enum: ["impression", "click"], required: true },
    creativeCacheHit: { type: Boolean, default: false },
    signalCacheHit: { type: Boolean, default: false },
    latencyMs: { type: Number, default: 0 },
    signalSnapshot: {
      tempC: Number,
      aqi: Number,
      condition: String,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

AdEventSchema.index({ campaignId: 1, type: 1, createdAt: -1 });

const AdEvent: Model<IAdEvent> =
  mongoose.models.AdEvent || mongoose.model<IAdEvent>("AdEvent", AdEventSchema);

export default AdEvent;
