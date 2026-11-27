import { handleOnboardingRequest } from "@/server/handlers/onboarding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return handleOnboardingRequest(request);
}