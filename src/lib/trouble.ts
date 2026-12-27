/** A problem worth telling the person about, in words they can act on. */
export class Trouble extends Error {
  constructor(
    message: string,
    public status = 400,
    /** Extra detail for the person who runs the site. */
    public fix = "",
  ) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });

export function said(e: unknown, owner = false) {
  if (e instanceof Trouble) return { status: e.status, error: owner && e.fix ? `${e.message} ${e.fix}` : e.message };
  console.error(e);
  return { status: 500, error: "Something broke on our side. Try again." };
}
