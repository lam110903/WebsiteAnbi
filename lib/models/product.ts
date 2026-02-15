import mongoose, { Schema, Document } from 'mongoose';
import './category.ts'; // Import Category model
import './manufacturer.ts'; // Import Manufacturer model

export interface IProduct extends Document {
  name: string;
  slug: string; // URL-friendly version của name
  description: string;
  image: string; // ảnh chính
  subImages: string[]; // 5 ảnh phụ
  colors: { color: string; image?: string; colorCode?: string }[]; // danh sách màu sắc với ảnh và mã màu
  version?: string; // phiên bản sản phẩm (legacy)
  versions?: { name: string; image?: string }[]; // danh sách phiên bản với ảnh
  originalPrice: number;
  sellingPrice: number;
  stock: number;
  category: string; // category _id
  manufacturer: string; // manufacturer _id
  author?: string; // tác giả/người tạo
  sold: number;
  rating: number; // từ 0-5
  comments: { name: string; text: string; createdAt?: Date }[]; // bình luận
  isFeatured: boolean; // sản phẩm nổi bật
  isSale: boolean; // sale/khuyến mãi
  isDiscount: boolean; // có giảm giá hay không
  views: number; // lượt xem
  createdAt?: Date;
  updatedAt?: Date;
}

const ProductSchema: Schema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, unique: true, lowercase: true, sparse: true },
  description: { type: String },
  image: { type: String }, // ảnh chính
  subImages: { type: [String], default: [] }, // 5 ảnh phụ
  colors: [{ 
    color: { type: String, required: true },
    image: { type: String },
    colorCode: { type: String }
  }], // danh sách màu với ảnh và mã màu
  version: { type: String }, // phiên bản (legacy)
  versions: [{
    name: { type: String, required: true },
    image: { type: String }
  }], // danh sách phiên bản với ảnh
  originalPrice: { type: Number, required: true },
  sellingPrice: { type: Number, required: true },
  stock: { type: Number, default: 0 },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  manufacturer: { type: Schema.Types.ObjectId, ref: 'Manufacturer', required: true },
  author: { type: String, default: 'Admin' }, // tác giả/người tạo
  sold: { type: Number, default: 0 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  comments: [{
    name: { type: String },
    text: { type: String },
    createdAt: { type: Date, default: Date.now }
  }],
  isFeatured: { type: Boolean, default: false }, // nổi bật
  isSale: { type: Boolean, default: false }, // sale
  isDiscount: { type: Boolean, default: false }, // giảm giá
  views: { type: Number, default: 0 }, // lượt xem
}, { timestamps: true });

// Middleware: Tự động tạo slug từ name trước khi save
// eslint-disable-next-line @typescript-eslint/no-explicit-any
ProductSchema.pre('save', function(this: any) {
  if (!this.slug && this.name) {
    const vietnameseMap: { [key: string]: string } = {
      'à': 'a', 'á': 'a', 'ạ': 'a', 'ả': 'a', 'ã': 'a',
      'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ậ': 'a', 'ẩ': 'a', 'ẫ': 'a',
      'è': 'e', 'é': 'e', 'ẹ': 'e', 'ẻ': 'e', 'ẽ': 'e',
      'ê': 'e', 'ề': 'e', 'ế': 'e', 'ệ': 'e', 'ể': 'e', 'ễ': 'e',
      'ì': 'i', 'í': 'i', 'ị': 'i', 'ỉ': 'i', 'ĩ': 'i',
      'ò': 'o', 'ó': 'o', 'ọ': 'o', 'ỏ': 'o', 'õ': 'o',
      'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ộ': 'o', 'ổ': 'o', 'ỗ': 'o',
      'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ợ': 'o', 'ở': 'o', 'ỡ': 'o',
      'ù': 'u', 'ú': 'u', 'ụ': 'u', 'ủ': 'u', 'ũ': 'u',
      'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ự': 'u', 'ử': 'u', 'ữ': 'u',
      'ỳ': 'y', 'ý': 'y', 'ỵ': 'y', 'ỷ': 'y', 'ỹ': 'y',
      'đ': 'd'
    };

    this.slug = String(this.name)
      .toLowerCase()
      .replace(/[àáạảãâầấậẩẫèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g, (char: string) => {
        return vietnameseMap[char] || char;
      })
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
});

export default mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
