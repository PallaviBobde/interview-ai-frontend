import { z } from "zod";

export type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: z.ZodError };

export async function parseBody<T>(
  request: Request,
  schema: z.ZodSchema<T>,
): Promise<ParseResult<T>> {
  const body = await request.json();
  const result = schema.safeParse(body);

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
