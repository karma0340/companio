import { NextRequest, NextResponse } from "next/server";
import { clearOtp, generateAndStoreOtp } from "@/lib/otp-store";
// TODO: Re-enable SMS OTP when DLT/WhatsApp is active
// import { checkOtpCooldown } from "@/lib/otp-store";
// import { sendSmsOtp } from "@/lib/sms";
import { sendEmailOtp } from "@/lib/email";
// import { validateIndianMobileNumber } from "@/lib/phone";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawInput = String(body.email || body.phone || body.identifier || "").trim();

    if (!rawInput) {
      return NextResponse.json(
        { success: false, error: "Please Continue with Google to sign in." },
        { status: 400 }
      );
    }

    let identifier = rawInput;
    const isEmail = rawInput.includes("@");

    if (isEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(rawInput)) {
        return NextResponse.json(
          { success: false, error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
      identifier = rawInput.toLowerCase();
    } else {
      // TODO: Re-enable SMS OTP when DLT/WhatsApp is active
      return NextResponse.json(
        {
          success: false,
          error: "Mobile SMS verification is temporarily paused. Please Continue with Google.",
          provider: "SMS_DISABLED",
        },
        { status: 410 }
      );
      /*
      const phoneValidation = validateIndianMobileNumber(rawInput);
      if (!phoneValidation.isValid) {
        return NextResponse.json(
          {
            success: false,
            error: phoneValidation.error || "Please enter a valid 10-digit Indian mobile number.",
          },
          { status: 400 }
        );
      }
      identifier = phoneValidation.e164;

      const cooldown = checkOtpCooldown(identifier);
      if (!cooldown.allowed) {
        return NextResponse.json(
          {
            success: false,
            error: `Please wait ${cooldown.waitSeconds} seconds before requesting another SMS code.`,
            retryAfterSeconds: cooldown.waitSeconds,
          },
          { status: 429 }
        );
      }
      */
    }

    const code = generateAndStoreOtp(identifier);
    // TODO: Re-enable SMS dispatch branch when DLT/WhatsApp is active:
    // const result = isEmail ? await sendEmailOtp(identifier, code) : await sendSmsOtp(identifier, code);
    const result = await sendEmailOtp(identifier, code);

    if (!result || !result.success) {
      clearOtp(identifier);
      return NextResponse.json(
        {
          success: false,
          error:
            result?.error ||
            "Unable to deliver SMS verification code right now. Please try again in a moment.",
          provider: isEmail ? "EMAIL" : "SMS",
        },
        { status: 502 }
      );
    }

    console.log(`[AUTH OTP SENT] Target: ${identifier} | Provider: ${result.provider}`);

    return NextResponse.json({
      success: true,
      message: isEmail
        ? `Verification code sent to ${identifier}.`
        : `6-digit verification code sent via SMS to ${identifier}.`,
      identifier,
      isEmail,
      provider: isEmail ? "EMAIL" : "SMS",
    });
  } catch (error) {
    console.error("[AUTH OTP SEND ERROR]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to dispatch verification code. Please try again." },
      { status: 500 }
    );
  }
}
