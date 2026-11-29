import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRule {
  metric: "tempC" | "aqi" | "condition";
  operator: "gt" | "lt" | "gte" | "lte" | "eq" | "neq";
  value: number | string;
}

export interface ICampaign extends Document {
  name: string;
  brand: string;
  productContext: string;
  targetCities: string[]; // lowercase city names, or ["*"] for all cities
  rules: IRule[];
  priority: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RuleSchema = new Schema<IRule>(
  {
    metric: {
      type: String,
      enum: ["tempC", "aqi", "condition"],
      required: true,
    },
    operator: {
      type: String,
      enum: ["gt", "lt", "gte", "lte", "eq", "neq"],
      required: true,
    },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { _id: false },
);

const CampaignSchema = new Schema<ICampaign>(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    productContext: { type: String, required: true },
    targetCities: { type: [String], default: ["*"] },
    rules: { type: [RuleSchema], default: [] },
    priority: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

CampaignSchema.index({ isActive: 1, targetCities: 1, priority: -1 });

const Campaign: Model<ICampaign> =
  mongoose.models.Campaign ||
  mongoose.model<ICampaign>("Campaign", CampaignSchema);

export default Campaign;
