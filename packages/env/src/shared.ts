import { z } from "zod";

export const sharedServer = {
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
};
