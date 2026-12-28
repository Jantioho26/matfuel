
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

      const { email } = await req.json();
      const invitedEmail = String(email ?? "").trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invitedEmail)) {
        return Response.json(
          { error: "Please enter a valid email address." },
          { status: 400 },
        );
      }

      // Confirm the signed-in user is a family admin.
      const { data: membership, error: membershipError } =
        await ctx.supabase
          .from("family_members")
          .select("family_id, role")
          .eq("user_id", userId)
          .maybeSingle();

      if (membershipError || !membership) {
        return Response.json(
          { error: "Your family membership could not be verified." },
          { status: 403 },
        );
      }

      if (membership.role !== "admin") {
        return Response.json(
          { error: "Only family admins can send invitations." },
          { status: 403 },
        );
      }

      // Generate a random invitation token.
      const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
      const token = Array.from(tokenBytes)
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

      // Store only the SHA-256 hash of the token.
      const tokenHashBuffer = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(token),
      );

      const tokenHash = Array.from(
        new Uint8Array(tokenHashBuffer),
      )
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

      // Revoke any previous pending invitation for this email.
      const { error: revokeError } = await ctx.supabaseAdmin
        .from("family_invitations")
        .update({ status: "revoked" })
        .ilike("email", invitedEmail)
        .eq("status", "pending");

      if (revokeError) {
        throw revokeError;
      }

      // Create the new invitation.
      const { data: invitation, error: invitationError } =
        await ctx.supabaseAdmin
          .from("family_invitations")
          .insert({
            family_id: membership.family_id,
            email: invitedEmail,
            invited_by: userId,
            token_hash: tokenHash,
          })
          .select("id")
          .single();

      if (invitationError || !invitation) {
        throw invitationError ?? new Error("Could not create invitation.");
      }

      const serviceId = Deno.env.get("EMAILJS_SERVICE_ID");
      const templateId = Deno.env.get("EMAILJS_TEMPLATE_ID");
      const publicKey = Deno.env.get("EMAILJS_PUBLIC_KEY");
      const privateKey = Deno.env.get("EMAILJS_PRIVATE_KEY");
      const appUrl = Deno.env.get("APP_URL");

      if (!serviceId || !templateId || !publicKey || !privateKey || !appUrl) {
        throw new Error("Email settings are incomplete.");
      }

      const invitationLink =
        `${appUrl.replace(/\/$/, "")}/?invite=${token}`;

      // Send the invitation email through EmailJS.
      const emailResponse = await fetch(
        "https://api.emailjs.com/api/v1.0/email/send",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            service_id: serviceId,
            template_id: templateId,
            user_id: publicKey,
            accessToken: privateKey,
            template_params: {
              to_email: invitedEmail,
              invitation_link: invitationLink,
            },
          }),
        },
      );

      if (!emailResponse.ok) {
        const emailError = await emailResponse.text();

        await ctx.supabaseAdmin
          .from("family_invitations")
          .update({ status: "revoked" })
          .eq("id", invitation.id);

        throw new Error(`EmailJS error: ${emailError}`);
      }

      return Response.json({
        success: true,
        message: "Family invitation sent successfully!",
      });
    } catch (error) {
      console.error("Invitation error:", error);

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
