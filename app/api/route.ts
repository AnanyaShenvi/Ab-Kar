import { NextResponse, NextRequest } from "next/server";
import { ClientError } from "../../logic";
import { execute } from "../../db";
export async function POST(req: NextRequest) {
  if (
    req.headers.get("x-abkar") !== "1" ||
    Number(req.headers.get("content-length")) > 3800000
  )
    return new Response(null, { status: 403 });
  try {
    const b = await req.json();
    const { cookie, ...data }: any = await execute(
      b,
      req.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] || req.cookies.get("abkar")?.value || "",
    );
    const res = NextResponse.json(data);
    if (cookie)
      res.cookies.set("abkar", cookie, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: 604800,
        path: "/",
      });
    if (data.guest) res.cookies.delete("abkar");
    return res;
  } catch (e: any) {
    return NextResponse.json(
      {
        error: e instanceof ClientError ? e.message : "Request failed",
      },
      { status: e instanceof ClientError ? 400 : 500 },
    );
  }
}
