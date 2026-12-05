// Shapes of the JSON our API route handlers send back.
// Client components use these when they read `response.json()`, so the
// responses are typed instead of being implicitly `any`.
import type { Listing } from "@/lib/listings/service";
import type { FieldErrors as ListingFieldErrors } from "@/lib/listings/validate";
import type { OwnProfile, UpdateProfileErrors } from "@/lib/profiles/service";
import type { FieldErrors as SignUpFieldErrors } from "@/lib/validation";

/** Every error response can carry a human-readable message. */
export type ApiError = { error?: string };

/** POST /api/listings and PATCH /api/listings/[id] */
export type ListingResponse = ApiError & {
  listing?: Pick<Listing, "id">;
  fields?: ListingFieldErrors;
};

/** POST /api/uploads */
export type UploadResponse = ApiError & { url?: string };

/** GET and PATCH /api/users/me */
export type ProfileResponse = ApiError & {
  profile?: OwnProfile;
  fields?: UpdateProfileErrors;
};

/** POST /api/users (sign-up) */
export type SignUpResponse = {
  id?: string;
  errors?: SignUpFieldErrors;
  code?: "EMAIL_TAKEN";
  message?: string;
};

/**
 * Reads a JSON body as type T. Returns an empty object when the body is
 * missing or isn't JSON, so callers can fall back to a default message.
 */
export async function readJson<T extends object>(
  response: Response,
): Promise<Partial<T>> {
  try {
    return (await response.json()) as Partial<T>;
  } catch {
    return {};
  }
}
