
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    try {
      if (req.method !== "POST") {
        return Response.json(
          { error: "Method not allowed." },
          { status: 405 },
        );
      }

      const userId = ctx.userClaims?.id;

      if (!userId) {
        return Response.json(
          { error: "You must be signed in." },
          { status: 401 },
        );
      }

      const { token } = await req.json();

      if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/i.test(token)
      ) {
        return Response.json(
          { error: "Invalid invitation link." },
          { status: 400 },
        );
      }

      // Hash the invitation token to match the stored database hash.
      const tokenHashBuffer = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(token),
      );

      const tokenHash = Array.from(
        new Uint8Array(tokenHashBuffer),
      )
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

      // Accept the invitation using the signed-in user's identity.
      const { data: familyId, error } = await ctx.supabase.rpc(
        "accept_family_invitation",
        {
          _token_hash: tokenHash,
        },
      );

      if (error) {
        console.error("Invitation acceptance error:", error);

        return Response.json(
          { error: error.message },
          { status: 400 },
        );
      }

      return Response.json({
        success: true,
        familyId,
        message: "You have successfully joined the MatFuel family!",
      });
    } catch (error) {
      console.error("Invitation acceptance error:", error);

      return Response.json(
        {
          error: error instanceof Error
            ? error.message
            : "Something went wrong.",
        },
        { status: 500 },
      );
    }
  }),
};
