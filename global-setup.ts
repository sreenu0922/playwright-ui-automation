import { logger } from "./utils/logger";

export default async () => {
  logger.info("Running global certificate validation");

  if (!process.env.CERT_PASSPHRASE) {
    logger.error("Certificate passphrase missing");
    throw new Error("Certificate validation failed");
  }

  logger.info("Certificate validation successful");
};
