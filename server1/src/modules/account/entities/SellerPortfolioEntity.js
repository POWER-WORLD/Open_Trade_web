import mongoose from 'mongoose';

const workSampleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    categories: { type: [String], required: true, default: ['general'] },
    subcategories: { type: [String], required: true, default: [] },
    clientName: { type: String, default: '', trim: true },
    completionDate: { type: String, default: null },
    projectUrl: { type: String, default: '', trim: true },
    coverImage: { type: String, default: '' },
    galleryImages: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const certificationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    issuingOrganization: { type: String, required: true, trim: true },
    issueDate: { type: String, default: null },
    expirationDate: { type: String, default: null },
    hasNoExpiration: { type: Boolean, default: false },
    credentialId: { type: String, default: '', trim: true },
    credentialUrl: { type: String, default: '', trim: true },
    certificateImage: { type: String, default: '' },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unverified'],
      default: 'unverified'
    }
  },
  { timestamps: true }
);

const experienceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    employmentType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Contract', 'Freelance', 'Self-employed', 'Internship'],
      default: 'Full-time'
    },
    location: { type: String, default: '', trim: true },
    startDate: { type: String, default: null },
    endDate: { type: String, default: null },
    isCurrent: { type: Boolean, default: false },
    description: { type: String, default: '', trim: true },
    skills: { type: [String], default: [] }
  },
  { timestamps: true }
);

const sellerPortfolioSchema = new mongoose.Schema(
  {
    seller_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    workSamples: {
      type: [workSampleSchema],
      default: []
    },
    certifications: {
      type: [certificationSchema],
      default: []
    },
    experiences: {
      type: [experienceSchema],
      default: []
    }
  },
  {
    timestamps: true,
    collection: 'seller_portfolios'
  }
);

export const SellerPortfolio =
  mongoose.models.SellerPortfolio || mongoose.model('SellerPortfolio', sellerPortfolioSchema);
