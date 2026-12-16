import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

import { sharedServer } from "@workspace/env/shared";

export const env = createEnv({
  server: {
    ...sharedServer,
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.url(),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  emptyStringAsUndefined: true,
  skipValidation: process.env.SKIP_ENV_VALIDATION === "true",
});
