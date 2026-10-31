import { handleProfilePhotoRequest } from "@/modules/account/data/profile-photo-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = handleProfilePhotoRequest;
export const PUT = handleProfilePhotoRequest;
export const DELETE = handleProfilePhotoRequest;
