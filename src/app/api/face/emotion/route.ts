
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Please upload a valid image." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image size must be less than 10 MB." },
        { status: 400 }
      );
    }

    const body = new FormData();
    body.append("file", file, file.name);

    const apiUrl =
      process.env.FACE_API_URL || "http://127.0.0.1:8001";

    const response = await fetch(
      `${apiUrl}/emotion/analyze`,
      {
        method: "POST",
        body,
        cache: "no-store",
      }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            result.detail ||
            result.error ||
            "Emotion analysis failed.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error("Emotion API Error:", error);

    return NextResponse.json(
      {
        error:
          "Unable to connect to Python Face Analysis Service.",
      },
      { status: 500 }
    );
  }
}
