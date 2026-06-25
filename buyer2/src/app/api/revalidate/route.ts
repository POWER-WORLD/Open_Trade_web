import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * On-demand revalidation endpoint.
 *
 * Called by the seller app (or backend webhooks) after data mutations
 * (create / update / delete products, services, etc.) to bust the
 * buyer storefront's server-side cache so fresh data appears immediately.
 *
 * POST /api/revalidate
 * Body: { "tags": ["products"] }
 *   or: { "tag": "products" }
 *
 * The revalidation secret is optional but recommended for production.
 * Set REVALIDATION_SECRET in .env to enable.
 */

const VALID_TAGS = new Set([
  "marketplace",
  "products",
  "services",
  "shops",
  "providers",
]);

export async function POST(request: NextRequest) {
  try {
    // Optional secret check
    const secret = process.env.REVALIDATION_SECRET;

    if (secret) {
      const authHeader = request.headers.get("x-revalidation-secret") || "";

      if (authHeader !== secret) {
        return NextResponse.json(
          { success: false, message: "Invalid revalidation secret" },
          { status: 401 },
        );
      }
    }

    const body = await request.json().catch(() => ({}));
    const rawTags: string[] = Array.isArray(body.tags)
      ? body.tags
      : typeof body.tag === "string"
        ? [body.tag]
        : [];

    const tags = rawTags.filter((t) => VALID_TAGS.has(t));

    if (tags.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: `No valid tags provided. Valid tags: ${[...VALID_TAGS].join(", ")}`,
        },
        { status: 400 },
      );
    }

    // Revalidate each tag using stale-while-revalidate semantics
    for (const tag of tags) {
      revalidateTag(tag, "max");
    }

    // Always revalidate the umbrella "marketplace" tag when any entity changes
    if (!tags.includes("marketplace")) {
      revalidateTag("marketplace", "max");
    }

    return NextResponse.json({
      success: true,
      message: `Revalidated tags: ${tags.join(", ")}`,
      revalidatedTags: tags,
    });
  } catch (error) {
    console.error("[Revalidate] Error processing revalidation request:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error during revalidation" },
      { status: 500 },
    );
  }
}

/**
 * Health-check / discovery endpoint.
 */
export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Revalidation endpoint is active",
    validTags: [...VALID_TAGS],
  });
}
