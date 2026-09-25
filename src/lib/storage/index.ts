import { localFileStorage } from "./local-storage";
import type { Storage } from "./types";

export type { Storage, UploadFolder, UploadInput, UploadResult, ImageVariantWidth } from "./types";
export { UPLOAD_FOLDERS, isUploadFolder, IMAGE_VARIANT_WIDTHS } from "./types";

export const storage: Storage = localFileStorage;
