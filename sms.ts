import { randomInt } from "node:crypto";
export async function send(phone: string) {
  if (process.env.NODE_ENV !== "production") return "246810";
  const url = phone.includes("@") ? process.env.EMAIL_URL : process.env.SMS_URL;
  if (!url?.startsWith("https://") || !process.env.SMS_KEY)
    throw Error("SMS unavailable");
  const code = String(randomInt(100000, 1000000));
  const r = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.SMS_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(
      phone.includes("@") ? { email: phone, code } : { phone, code },
    ),
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw Error("Delivery failed");
  return code;
}
