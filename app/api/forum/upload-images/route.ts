import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY;
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET;

// Validate Cloudinary config
if (cloudName && cloudinaryApiKey && cloudinaryApiSecret) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: cloudinaryApiKey,
    api_secret: cloudinaryApiSecret,
  });
} else {
  console.warn('[API/FORUM/UPLOAD] Cloudinary credentials not fully configured');
}

/**
 * POST /api/forum/upload-images
 * Upload images for forum posts
 */
export async function POST(req: NextRequest) {
  try {
    // Check Cloudinary config
    if (!cloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
      return NextResponse.json(
        { error: 'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in environment.' },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    if (files.length > 4) {
      return NextResponse.json(
        { error: 'Maximum 4 images allowed' },
        { status: 400 }
      );
    }

    const uploadedUrls: string[] = [];

    for (const file of files) {
      // Validate file is an image
      if (!file.type.startsWith('image/')) {
        return NextResponse.json(
          { error: `File ${file.name} is not an image` },
          { status: 400 }
        );
      }

      // Max 5MB per file
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: `File ${file.name} exceeds 5MB limit` },
          { status: 400 }
        );
      }

      try {
        const buffer = await file.arrayBuffer();
        
        const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder: 'forum-posts',
              resource_type: 'auto',
              quality: 'auto:good',
              fetch_format: 'auto',
            },
            (error, result) => {
              if (error) {
                console.error(`[API/FORUM/UPLOAD] Cloudinary error for ${file.name}:`, error);
                reject(error);
              } else {
                resolve(result as Record<string, unknown>);
              }
            }
          );

          uploadStream.on('error', (err) => {
            console.error(`[API/FORUM/UPLOAD] Upload stream error for ${file.name}:`, err);
            reject(err);
          });

          uploadStream.end(Buffer.from(buffer));
        });

        const uploadResult = result as Record<string, unknown>;
        if (!uploadResult.secure_url) {
          throw new Error('No secure_url in Cloudinary response');
        }
        uploadedUrls.push(uploadResult.secure_url as string);
      } catch (uploadError) {
        const errorMessage = uploadError instanceof Error ? uploadError.message : String(uploadError);
        console.error(`[API/FORUM/UPLOAD] Error uploading ${file.name}:`, errorMessage);
        return NextResponse.json(
          { 
            error: `Failed to upload ${file.name}`,
            details: errorMessage,
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        urls: uploadedUrls,
      },
    });
  } catch (error) {
    console.error('[API/FORUM/UPLOAD] Error:', error);
    return NextResponse.json(
      { error: 'Failed to upload images', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
