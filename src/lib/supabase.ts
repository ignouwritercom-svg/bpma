import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false
      }
    })
  : null;

const BUCKET_NAME = "documents";

/**
 * Uploads a file (Buffer or Base64 string) to Supabase Storage
 * Returns the public URL of the uploaded file on success, or null on failure.
 */
export async function uploadToSupabase(
  fileData: Buffer | string,
  fileName: string,
  contentType: string
): Promise<string | null> {
  if (!supabase) {
    console.warn("Supabase client is not configured. Missing NEXT_PUBLIC_SUPABASE_URL or keys.");
    return null;
  }

  try {
    let fileBody: Buffer;
    if (Buffer.isBuffer(fileData)) {
      fileBody = fileData;
    } else if (typeof fileData === "string") {
      const base64Content = fileData.includes(";base64,")
        ? fileData.split(";base64,")[1]
        : fileData;
      fileBody = Buffer.from(base64Content, "base64");
    } else {
      throw new Error("Invalid file data type");
    }

    // Try uploading to the bucket
    let { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, fileBody, {
        contentType,
        upsert: true
      });

    // If the bucket doesn't exist, try to create it automatically
    if (error && (
      error.message?.toLowerCase().includes("not found") || 
      error.message?.toLowerCase().includes("does not exist") ||
      (error as any).status === 404
    )) {
      console.log(`Supabase Bucket "${BUCKET_NAME}" not found. Attempting to create it...`);
      const { error: createError } = await supabase.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 10 * 1024 * 1024 // 10MB
      });

      if (!createError) {
        console.log(`Supabase Bucket "${BUCKET_NAME}" created successfully. Retrying upload...`);
        const retryResult = await supabase.storage
          .from(BUCKET_NAME)
          .upload(fileName, fileBody, {
            contentType,
            upsert: true
          });
        data = retryResult.data;
        error = retryResult.error;
      } else {
        console.error("Failed to dynamically create Supabase bucket:", createError);
      }
    }

    if (error) {
      console.error(`Supabase storage upload error for "${fileName}":`, error);
      return null;
    }

    // Retrieve the public URL
    const { data: urlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(fileName);
    return urlData?.publicUrl || null;
  } catch (err) {
    console.error(`Exception during Supabase storage upload for "${fileName}":`, err);
    return null;
  }
}
