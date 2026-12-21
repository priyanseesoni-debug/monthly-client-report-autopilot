import { readSample, SyncError } from "../../../services/bigquery";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export async function GET() {
  try {
    return Response.json(await readSample(), {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=900" },
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof SyncError ? error.message : "BigQuery unavailable.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
