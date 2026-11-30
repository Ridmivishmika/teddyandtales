import mongoose from 'mongoose';

const VariantSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    price: { type: Number, default: 0 },
    stock: { type: Number, default: 0 },
    sku: { type: String, default: '' },
    image: { type: String, default: '' },
  },
  { _id: true }
);

const ProductSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price must be positive'],
    },
    compareAtPrice: {
      type: Number,
      default: null,
    },
    costPrice: {
      type: Number,
      default: null,
    },
    sku: {
      type: String,
      default: '',
      trim: true,
    },
    barcode: {
      type: String,
      default: '',
      trim: true,
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    categoryName: {
      type: String,
      default: 'General',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    images: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    badge: {
      type: String,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    variants: [VariantSchema],
    shippingMethod: { type: String, default: '' },
    shippingOptions: { type: String, default: '' },
    shippingCost: { type: Number, default: 0 },
    isFreeShipping: { type: Boolean, default: false },
    estimatedDeliveryTime: { type: String, default: '' },
    handlingTime: { type: String, default: '1 Business Day' },
    returnPolicy: { type: String, default: '' },
    hasOffer: { type: Boolean, default: false },
    offerType: { type: String, default: null },
    offerName: { type: String, default: null },
    offerDiscountPercent: { type: Number, default: 0 },
    offerMinQuantity: { type: Number, default: 1 },
    ratings: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for alias compatibility
ProductSchema.virtual('id').get(function () {
  return this._id ? this._id.toHexString() : '';
});

ProductSchema.virtual('name').get(function () {
  return this.title;
});

ProductSchema.virtual('stock').get(function () {
  return this.stockQuantity;
});

export default mongoose.models.Product || mongoose.model('Product', ProductSchema);
