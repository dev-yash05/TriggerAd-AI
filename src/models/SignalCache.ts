import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISignalCache extends Document {
  cityKey: string;
  cityName: string;
  tempC: number;
  aqi: number;
  condition: "clear" | "cloudy" | "rain" | "haze" | "extreme_heat";
  expiresAt: Date;
}

const SignalCacheSchema = new Schema<ISignalCache>({
  cityKey: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  cityName: { type: String, required: true },
  tempC: { type: Number, required: true },
  aqi: { type: Number, required: true },
  condition: {
    type: String,
    enum: ["clear", "cloudy", "rain", "haze", "extreme_heat"],
    required: true,
  },
  expiresAt: { type: Date, required: true },
});

// MongoDB TTL index: auto-deletes document when expiresAt is reached
SignalCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const SignalCache: Model<ISignalCache> =
  mongoose.models.SignalCache ||
  mongoose.model<ISignalCache>("SignalCache", SignalCacheSchema);

export default SignalCache;
