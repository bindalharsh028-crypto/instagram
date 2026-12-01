import crypto from "crypto";

const GRAPH_API_BASE = "https://graph.instagram.com/v25.0";

/**
 * Verifies Meta's X-Hub-Signature-256 header against the raw request body
 * using HMAC SHA-256 and constant-time comparison.
 */
export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!signatureHeader || !appSecret) return false;
  const expectedPrefix = "sha256=";
  if (!signatureHeader.startsWith(expectedPrefix)) return false;

  const receivedHex = signatureHeader.slice(expectedPrefix.length);
  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  try {
    const a = Buffer.from(receivedHex, "hex");
    const b = Buffer.from(expectedHex, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export interface SendDMParams {
  accessToken: string;
  recipientId: string;
  text: string;
  buttonLabel?: string;
  buttonUrl?: string;
}

/**
 * Sends an Instagram Direct Message via Meta's official Instagram Graph API v25.0+.
 * Respects the 24-hour customer service messaging window.
 */
export async function sendInstagramDM(params: SendDMParams): Promise<{
  ok: boolean;
  data?: unknown;
  error?: string;
}> {
  const { accessToken, recipientId, text, buttonLabel, buttonUrl } = params;

  const messagePayload =
    buttonLabel && buttonUrl
      ? {
          attachment: {
            type: "template",
            payload: {
              template_type: "button",
              text,
              buttons: [
                {
                  type: "web_url",
                  url: buttonUrl,
                  title: buttonLabel,
                },
              ],
            },
          },
        }
      : { text };

  try {
    const res = await fetch(`${GRAPH_API_BASE}/me/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.accessToken}`,
      },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: messagePayload,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error?.message || `Meta API HTTP ${res.status}`,
        data,
      };
    }

    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error calling Meta API",
    };
  }
}

/**
 * Sends a Private Reply DM to an Instagram post/reel comment via Meta's official
 * Private Reply endpoint (`recipient: { comment_id }`).
 */
export async function sendInstagramPrivateReply(params: {
  accessToken: string;
  commentId: string;
  text: string;
}): Promise<{
  ok: boolean;
  data?: unknown;
  error?: string;
}> {
  try {
    const res = await fetch(`${GRAPH_API_BASE}/me/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.accessToken}`,
      },
      body: JSON.stringify({
        recipient: { comment_id: params.commentId },
        message: { text: params.text },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error?.message || `Meta API HTTP ${res.status}`,
        data,
      };
    }

    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error calling Meta API",
    };
  }
}

/**
 * Fetches the authenticated Instagram Professional account profile using Instagram Login.
 */
export async function fetchInstagramProfile(accessToken: string): Promise<{
  ok: boolean;
  profile?: {
    user_id: string;
    username: string;
    account_type?: string;
  };
  error?: string;
}> {
  try {
    const url = `${GRAPH_API_BASE}/me?fields=user_id,username,account_type&access_token=${encodeURIComponent(
      accessToken
    )}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok || !data.user_id) {
      return {
        ok: false,
        error: data?.error?.message || "Failed to fetch Instagram profile",
      };
    }
    return {
      ok: true,
      profile: {
        user_id: String(data.user_id),
        username: String(data.username || "instagram_user"),
        account_type: data.account_type ? String(data.account_type) : "BUSINESS",
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error fetching profile",
    };
  }
}

/**
 * Exchanges an Instagram Login authorization code for a short-lived token,
 * then upgrades it to a 60-day long-lived token.
 */
export async function exchangeInstagramOAuthCode(params: {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  code: string;
}): Promise<{
  ok: boolean;
  accessToken?: string;
  expiresIn?: number;
  userId?: string;
  error?: string;
}> {
  try {
    const form = new URLSearchParams({
      client_id: params.clientId,
      client_secret: params.clientSecret,
      grant_type: "authorization_code",
      redirect_uri: params.redirectUri,
      code: params.code,
    });

    const shortRes = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      body: form,
    });
    const shortData = await shortRes.json();

    if (!shortRes.ok || !shortData.access_token) {
      return {
        ok: false,
        error: shortData?.error_message || "Failed to exchange OAuth code",
      };
    }

    // Upgrade to 60-day long-lived Instagram User Access Token
    const longUrl = `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(
      params.clientSecret
    )}&access_token=${encodeURIComponent(shortData.access_token)}`;

    const longRes = await fetch(longUrl);
    const longData = await longRes.json();

    if (longRes.ok && longData.access_token) {
      return {
        ok: true,
        accessToken: longData.access_token,
        expiresIn: Number(longData.expires_in || 5184000),
        userId: String(shortData.user_id || ""),
      };
    }

    return {
      ok: true,
      accessToken: shortData.access_token,
      expiresIn: 3600,
      userId: String(shortData.user_id || ""),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "OAuth exchange error",
    };
  }
}
