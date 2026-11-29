import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICreativeCache extends Document {
  cacheKey: string;
  campaignId: mongoose.Types.ObjectId;
  headline: string;
  subtext: string;
  cta: string;
  expiresAt: Date;
}

const CreativeCacheSchema = new Schema<ICreativeCache>({
  cacheKey: { type: String, required: true, unique: true },
  campaignId: { type: Schema.Types.ObjectId, ref: "Campaign", required: true },
  headline: { type: String, required: true },
  subtext: { type: String, required: true },
  cta: { type: String, required: true },
  expiresAt: { type: Date, required: true },
});

// MongoDB TTL index: auto-deletes expired creatives
CreativeCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CreativeCache: Model<ICreativeCache> =
  mongoose.models.CreativeCache ||
  mongoose.model<ICreativeCache>("CreativeCache", CreativeCacheSchema);

export default CreativeCache;
