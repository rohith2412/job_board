import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { removeVariable, saveVariable, showVariable, variableNames } from "@/lib/site-variables";

const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

// The variables saved on the admin page. The list has only names; a value is sent when the admin asks to see that one.
export async function GET() {
  if (!(await isAdmin())) return answer({ error: "Unauthorized" }, 401);
  return answer({ names: await variableNames() });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return answer({ error: "Unauthorized" }, 401);
  const { show, remove, name, value } = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (typeof show === "string") return answer({ value: await showVariable(show) });
  if (typeof remove === "string") await removeVariable(remove);
  else {
    const error = await saveVariable(name, value);
    if (error) return answer({ error }, 400);
  }
  return answer({ names: await variableNames() });
}
