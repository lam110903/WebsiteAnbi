import type { MetadataRoute } from "next";
import connectDB from "@/lib/mongodb";
import BlogModel from "@/lib/models/blog";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.anbi.vn";

const staticPages = [
  { path: "/", priority: 1, changeFrequency: "weekly" as const },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/contact", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/news", priority: 0.9, changeFrequency: "daily" as const },
  { path: "/product", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/product/san-pham-so", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/product/linh-kien", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/categories", priority: 0.7, changeFrequency: "weekly" as const },
  { path: "/services/design-web", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/services/design-software", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/services/dich-vu-seo", priority: 0.9, changeFrequency: "monthly" as const },
  { path: "/services/SMMPanel", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/ShopMMO", priority: 0.7, changeFrequency: "weekly" as const },
  { path: "/BellMMO", priority: 0.7, changeFrequency: "weekly" as const },
  { path: "/forum", priority: 0.7, changeFrequency: "daily" as const },
  { path: "/forum/job", priority: 0.7, changeFrequency: "weekly" as const },
  { path: "/forum/job/viec-lam-ngay", priority: 0.7, changeFrequency: "weekly" as const },
  { path: "/tien-ich", priority: 0.6, changeFrequency: "monthly" as const },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/tos", priority: 0.3, changeFrequency: "yearly" as const },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = staticPages.map((page) => ({
    url: `${siteUrl}${page.path}`,
    lastModified: now,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  try {
    await connectDB();
    const blogs = await BlogModel.find({
      isPublished: true,
      slug: { $exists: true, $ne: "" },
    })
      .select("slug updatedAt publishedAt")
      .lean();

    entries.push(
      ...blogs.map((blog) => ({
        url: `${siteUrl}/news/${encodeURIComponent(blog.slug)}`,
        lastModified: blog.updatedAt || blog.publishedAt || now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }))
    );
  } catch (error) {
    console.error("Unable to load blog URLs for sitemap:", error);
  }

  return entries;
}