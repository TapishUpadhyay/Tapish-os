import { NextResponse } from "next/server";
import { checkGoogleFitConnection } from "@/lib/googleFit";

export const dynamic = "force-dynamic"; // never cache — this is a live connectivity check

export async function GET() {
  const status = await checkGoogleFitConnection();
  return NextResponse.json(status);
}
