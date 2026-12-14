
import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const maxDuration = 300;

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
];

const VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/x-msvideo",
];

export async function POST(request: NextRequest) {
  try {
    // 1. Verify logged-in user

    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            } catch {
              // Middleware may handle cookie updates.
            }
          },
        },
      }
    );


const {
  data: { user },
  error: authError,
} = await supabase.auth.getUser();

if (authError || !user) {
  return NextResponse.json(
    { error: "Please login first." },
    { status: 401 }
  );
}

// Get the logged-in user's Supabase access token
const {
  data: { session },
  error: sessionError,
} = await supabase.auth.getSession();

if (sessionError || !session?.access_token) {
  return NextResponse.json(
    { error: "Supabase access token is missing." },
    { status: 401 }
  );
}

const accessToken = session.access_token;


    // 2. Read uploaded files

    const formData = await request.formData();

    const image = formData.get("reference_image");
    const video = formData.get("video");

    if (!(image instanceof File) || !(video instanceof File)) {
      return NextResponse.json(
        { error: "Both image and video are required." },
        { status: 400 }
      );
    }

    // 3. Validate files

    if (!IMAGE_TYPES.includes(image.type)) {
      return NextResponse.json(
        { error: "Only JPG and PNG images are allowed." },
        { status: 400 }
      );
    }

    if (!VIDEO_TYPES.includes(video.type)) {
      return NextResponse.json(
        { error: "Only MP4, MOV and AVI videos are allowed." },
        { status: 400 }
      );
    }

    if (image.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "Image must be smaller than 8 MB." },
        { status: 413 }
      );
    }

    if (video.size > MAX_VIDEO_SIZE) {
      return NextResponse.json(
        { error: "Video must be smaller than 100 MB." },
        { status: 413 }
      );
    }

    // 4. Forward files to Python API

    const pythonForm = new FormData();

    pythonForm.append("reference_image", image);
    pythonForm.append("video_file", video);

    const apiUrl = process.env.FACE_SERVICE_URL;
    const apiSecret = process.env.FACE_API_SECRET;

    if (!apiUrl || !apiSecret) {
      return NextResponse.json(
        { error: "Face API configuration is missing." },
        { status: 500 }
      );
    }

    const response = await fetch(
      `${apiUrl.replace(/\/$/, "")}/video/search`,
      {
        method: "POST",
        headers: {
  "Authorization": `Bearer ${accessToken}`,
  "X-Face-API-Secret": apiSecret,
},
        body: pythonForm,
        cache: "no-store",
        signal: AbortSignal.timeout(300000),
      }
    );

    // 5. Handle Python response

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            result?.detail ||
            result?.error ||
            "Video search failed.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(result, {
      status: 200,
    });

  } catch (error) {
    console.error("Video Search API Error:", error);

    return NextResponse.json(
      { error: "Unable to process video search." },
      { status: 500 }
    );
  }
}
