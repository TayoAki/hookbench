import { auth } from "@/lib/auth";

const run = (req: Request) => auth().handler(req);
export { run as GET, run as POST };
