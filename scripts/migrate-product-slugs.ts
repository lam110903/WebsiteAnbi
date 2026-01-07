import mongoose from 'mongoose';
import '../lib/models/product.ts';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/your-database';

const generateSlug = (name: string): string => {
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

  return String(name)
    .toLowerCase()
    .replace(/[àáạảãâầấậẩẫèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g, (char: string) => {
      return vietnameseMap[char] || char;
    })
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

async function migrateProductSlugs() {
  try {
    console.log('🔄 Đang kết nối MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Đã kết nối MongoDB');

    const Product = mongoose.models.Product;
    
    // Lấy tất cả sản phẩm không có slug hoặc slug rỗng
    const products = await Product.find({
      $or: [
        { slug: { $exists: false } },
        { slug: null },
        { slug: '' }
      ]
    });

    console.log(`📦 Tìm thấy ${products.length} sản phẩm cần tạo slug`);

    let updated = 0;
    let failed = 0;

    for (const product of products) {
      try {
        const slug = generateSlug(product.name);
        
        // Kiểm tra slug có bị trùng không
        const existingProduct = await Product.findOne({ slug, _id: { $ne: product._id } });
        
        if (existingProduct) {
          // Nếu trùng, thêm ID vào cuối
          product.slug = `${slug}-${product._id.toString().slice(-6)}`;
          console.log(`⚠️  Slug trùng, đã thêm ID: ${product.name} -> ${product.slug}`);
        } else {
          product.slug = slug;
        }
        
        await product.save();
        updated++;
        console.log(`✅ [${updated}/${products.length}] ${product.name} -> ${product.slug}`);
      } catch (error) {
        failed++;
        console.error(`❌ Lỗi khi cập nhật ${product.name}:`, error);
      }
    }

    console.log('\n📊 Kết quả:');
    console.log(`   ✅ Thành công: ${updated}`);
    console.log(`   ❌ Thất bại: ${failed}`);
    console.log(`   📦 Tổng cộng: ${products.length}`);

  } catch (error) {
    console.error('❌ Lỗi:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Đã ngắt kết nối MongoDB');
  }
}

migrateProductSlugs();
