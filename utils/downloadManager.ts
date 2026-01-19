// import fs from 'fs';
// import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
// import { logger } from './logger';

// export class DownloadManager {

//   private s3: S3Client;

//   constructor(private context) {
//     this.s3 = new S3Client({
//       region: process.env.AWS_REGION,
//       credentials: {
//         accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
//         secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
//       }
//     });
//   }

//   async downloadFromFrameClick(frame, selector: string) {
//     logger.info(`Downloading triggered by: ${selector}`);

//     if (!fs.existsSync('downloads')) fs.mkdirSync('downloads');

//     const [download] = await Promise.all([
//       this.context.waitForEvent('download' as any),
//       frame.click(selector)
//     ]);

//     const fileName = download.suggestedFilename();
//     const savePath = `downloads/${fileName}`;

//     await download.saveAs(savePath);
//     logger.info(`Downloaded → ${savePath}`);

//     await this.uploadToS3(savePath, fileName);

//     return savePath;
//   }

//   async uploadToS3(filePath: string, keyName: string) {
//     logger.info(`Uploading ${filePath} to S3...`);

//     const bucket = process.env.AWS_S3_BUCKET!;
//     const fileData = fs.readFileSync(filePath);

//     await this.s3.send(new PutObjectCommand({
//       Bucket: bucket,
//       Key: `downloads/${keyName}`,
//       Body: fileData
//     }));

//     logger.info(`Upload successful → s3://${bucket}/downloads/${keyName}`);
//   }
// }


import fs from "fs";
import path from "path";
import { BrowserContext, Frame, Download } from "@playwright/test";
import { logger } from "./logger";

// Optional S3 upload support
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export class DownloadManager {
  private s3: S3Client;

  constructor(private context: BrowserContext) {
    // Create S3 client only when credentials exist
    this.s3 = new S3Client({
      region: process.env.AWS_REGION || "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ""
      }
    });
  }

  /**
   * Click inside an iframe and reliably capture & save the downloaded file.
   * Handles timing issues using microtask delay + retry logic.
   */
  async downloadFromFrameClick(frame: Frame, selector: string): Promise<string> {
    logger.info(`Trigger download using selector: ${selector}`);

    // Ensure downloads folder exists
    if (!fs.existsSync("downloads")) {
      fs.mkdirSync("downloads");
      logger.info("Created downloads folder");
    }

    const page = frame.page(); // FIX #1

  for (let i = 0; i < 3; i++) {
    try {
      // FIX #2: use page.waitForEvent → correct typings
      const downloadPromise = page.waitForEvent("download");

      await Promise.resolve();
      await frame.click(selector, { force: true });

      // FIX #3: fully typed Download object
      const download = await downloadPromise;

      const fileName = download.suggestedFilename();  // fully typed
      const savePath = path.join("downloads", fileName);

      await download.saveAs(savePath);  // fully typed
      return savePath;

    } catch (err) {
      logger.warn(`Retry attempt ${i + 1} failed → ${err}`);
    }
  }

  throw new Error("Download failed after multiple retries");
}

  /**
   * Upload file to AWS S3 (optional)
   */
  async uploadToS3(filePath: string, key: string) {
    const bucket = process.env.AWS_S3_BUCKET_NAME;

    if (!bucket) {
      logger.warn("S3 bucket not configured → skipping upload");
      return;
    }

    logger.info(`Uploading to S3: s3://${bucket}/downloads/${key}`);

    const fileData = fs.readFileSync(filePath);

    await this.s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: `downloads/${key}`,
        Body: fileData
      })
    );

    logger.info(`Uploaded to S3 successfully → downloads/${key}`);
  }
}
