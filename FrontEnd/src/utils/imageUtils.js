const DATA_IMAGE_PREFIX = "data:image/";

export const isSupportedImageValue = (value) =>
  typeof value === "string" &&
  (value.startsWith("http://") || value.startsWith("https://") || value.startsWith(DATA_IMAGE_PREFIX));

export const optimizeImageFileToDataUrl = (
  file,
  {
    maxWidth = 960,
    maxHeight = 960,
    quality = 0.82,
    outputType = "image/jpeg",
  } = {}
) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
        const targetWidth = Math.max(1, Math.round(image.width * scale));
        const targetHeight = Math.max(1, Math.round(image.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const context = canvas.getContext("2d");

        if (!context) {
          resolve(reader.result);
          return;
        }

        context.drawImage(image, 0, 0, targetWidth, targetHeight);

        const chosenOutputType = file.type === "image/png" ? "image/png" : outputType;
        resolve(canvas.toDataURL(chosenOutputType, quality));
      };

      image.onerror = () => reject(new Error("Unable to read image."));
      image.src = reader.result;
    };

    reader.onerror = () => reject(new Error("Unable to load file."));
    reader.readAsDataURL(file);
  });
