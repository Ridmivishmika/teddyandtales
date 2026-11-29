import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    // 1. If Cloudinary credentials are provided, use Cloudinary
    if (cloudName && apiKey && apiSecret) {
      const timestamp = Math.round(new Date().getTime() / 1000);
      const folder = 'teddyandtales_products';

      const stringToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash('sha1').update(stringToSign).digest('hex');

      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      uploadFormData.append('api_key', apiKey);
      uploadFormData.append('timestamp', String(timestamp));
      uploadFormData.append('folder', folder);
      uploadFormData.append('signature', signature);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: uploadFormData,
      });

      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || 'Failed to upload to Cloudinary.' },
          { status: res.status }
        );
      }

      return NextResponse.json({
        url: data.secure_url || data.url,
        secureUrl: data.secure_url,
        publicId: data.public_id,
      });
    }

    // 2. Fallback: Convert to Base64 Data URL (allows instant zero-config uploads during development/testing)
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || 'image/jpeg';
    const base64Data = `data:${mimeType};base64,${buffer.toString('base64')}`;

    return NextResponse.json({
      url: base64Data,
      secureUrl: base64Data,
      publicId: `local_${Date.now()}`,
    });
  } catch (err) {
    console.error('Error in /api/upload route:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error during upload.' },
      { status: 500 }
    );
  }
}
