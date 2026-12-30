import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { Resend } from "resend";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  const resendKey = process.env.RESEND_API_KEY;
  const recipient = searchParams.get("to")?.trim() || gmailUser || process.env.RESEND_EMAIL_TO;

  const status = {
    env: {
      GMAIL_USER: Boolean(gmailUser),
      GMAIL_APP_PASSWORD: Boolean(gmailPass),
      RESEND_API_KEY: Boolean(resendKey),
    },
    recipientConfigured: Boolean(recipient),
  };

  if (gmailUser && gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      await transporter.verify();

      if (searchParams.get("send") === "1" && recipient) {
        const info = await transporter.sendMail({
          from: `Welth Finance <${gmailUser}>`,
          to: recipient,
          subject: "Welth Live Email Test",
          html: `<p>Gmail SMTP is working on your live deployment.</p>`,
        });
        return NextResponse.json({
          ...status,
          success: true,
          method: "gmail-smtp",
          messageId: info.messageId,
        });
      }

      return NextResponse.json({
        ...status,
        success: true,
        method: "gmail-smtp",
        verified: true,
        hint: "Add ?send=1&to=your@gmail.com to send a real test email.",
      });
    } catch (error) {
      return NextResponse.json(
        {
          ...status,
          success: false,
          method: "gmail-smtp",
          error: error.message,
          code: error.code || null,
        },
        { status: 500 }
      );
    }
  }

  if (resendKey && recipient) {
    const resend = new Resend(resendKey);
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "Welth Finance <onboarding@resend.dev>",
      to: recipient,
      subject: "Welth Live Email Test",
      html: `<p>Testing Resend from live deployment.</p>`,
    });

    if (error) {
      return NextResponse.json(
        {
          ...status,
          success: false,
          method: "resend",
          error: error.message,
          note: "GMAIL_USER / GMAIL_APP_PASSWORD are missing on Vercel. Resend sandbox only delivers to the Resend account owner email.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ...status,
      success: true,
      method: "resend",
      messageId: data?.id,
    });
  }

  return NextResponse.json(
    {
      ...status,
      success: false,
      error: "No email provider configured in this environment. Set GMAIL_USER and GMAIL_APP_PASSWORD in Vercel.",
    },
    { status: 500 }
  );
}
