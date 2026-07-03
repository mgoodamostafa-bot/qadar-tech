import html2canvas from "html2canvas";

// Helper to convert canvas to ESC/POS image data
function canvasToEscPos(canvas: HTMLCanvasElement): Uint8Array {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get canvas context");

  const width = canvas.width;
  const height = canvas.height;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Calculate bytes per row (width / 8, rounded up)
  const bytesPerRow = Math.ceil(width / 8);
  const bufferLength = 8 + bytesPerRow * height;
  const escPosData = new Uint8Array(bufferLength);

  // Raster Bit Image command: GS v 0 m xL xH yL yH
  escPosData[0] = 0x1d; // GS
  escPosData[1] = 0x76; // v
  escPosData[2] = 0x30; // 0
  escPosData[3] = 0x00; // m (0 = normal)

  // Width in bytes
  escPosData[4] = bytesPerRow & 0xff; // xL
  escPosData[5] = (bytesPerRow >> 8) & 0xff; // xH

  // Height in pixels
  escPosData[6] = height & 0xff; // yL
  escPosData[7] = (height >> 8) & 0xff; // yH

  let offset = 8;
  for (let y = 0; y < height; y++) {
    for (let xBytes = 0; xBytes < bytesPerRow; xBytes++) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        const x = xBytes * 8 + bit;
        if (x < width) {
          const idx = (y * width + x) * 4;
          // Calculate brightness (grayscale)
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const alpha = data[idx + 3];

          // White threshold (if alpha is 0 or brightness is high, it's white)
          // Black = 1, White = 0 in ESC/POS
          if (alpha > 128 && (r < 128 || g < 128 || b < 128)) {
            byte |= 1 << (7 - bit);
          }
        }
      }
      escPosData[offset++] = byte;
    }
  }

  return escPosData;
}

/**
 * طباعة عنصر HTML عبر البلوتوث للطابعات الحرارية ESC/POS
 */
export async function printElementViaBluetooth(
  elementId: string,
  targetWidth: number = 384
): Promise<boolean> {
  try {
    if (!(navigator as any).bluetooth) {
      alert(
        "متصفحك لا يدعم طباعة البلوتوث (Web Bluetooth). جرب استخدام Google Chrome على أندرويد."
      );
      return false;
    }

    const element = document.getElementById(elementId);
    if (!element) throw new Error("Element not found");

    // We temporarily adjust the element to be printable width
    const originalWidth = element.style.width;
    const originalPosition = element.style.position;
    const originalVisibility = element.style.visibility;

    // Set width based on printer (384px for 58mm, 576px for 80mm)
    element.style.width = `${targetWidth}px`;
    element.style.position = "absolute";
    element.style.left = "0";
    element.style.top = "0";
    element.style.backgroundColor = "white";

    const canvas = await html2canvas(element, {
      width: targetWidth,
      scale: 1,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });

    // Restore original styles
    element.style.width = originalWidth;
    element.style.position = originalPosition;
    element.style.visibility = originalVisibility;

    const escPosImage = canvasToEscPos(canvas);

    // Common ESC/POS Commands
    const initCmd = new Uint8Array([0x1b, 0x40]); // Initialize
    const feedCmd = new Uint8Array([0x0a, 0x0a, 0x0a]); // Feed 3 lines
    const cutCmd = new Uint8Array([0x1d, 0x56, 0x41, 0x10]); // Partial Cut

    // Request Bluetooth Device
    const device = await (navigator as any).bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [
        "000018f0-0000-1000-8000-00805f9b34fb",
        "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
        "49535343-fe7d-4ae5-8fa9-9fafd205e455",
      ],
    });

    if (!device.gatt) throw new Error("Device does not support GATT");

    const server = await device.gatt.connect();

    // Find writable characteristic
    let writableCharacteristic: any = null;
    const services = await server.getPrimaryServices();

    for (const service of services) {
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        if (char.properties.write || char.properties.writeWithoutResponse) {
          writableCharacteristic = char;
          break;
        }
      }
      if (writableCharacteristic) break;
    }

    if (!writableCharacteristic) {
      throw new Error("لم يتم العثور على خدمة الطباعة في هذا الجهاز");
    }

    // Send chunks (BLE packet limits)
    const sendData = async (data: Uint8Array) => {
      const chunkSize = 100;
      for (let i = 0; i < data.length; i += chunkSize) {
        const chunk = data.slice(i, i + chunkSize);
        if (writableCharacteristic?.properties.writeWithoutResponse) {
          await writableCharacteristic.writeValueWithoutResponse(chunk);
        } else {
          await writableCharacteristic?.writeValue(chunk);
        }
        await new Promise((r) => setTimeout(r, 10));
      }
    };

    await sendData(initCmd);
    await sendData(escPosImage);
    await sendData(feedCmd);
    await sendData(cutCmd);

    // Disconnect
    device.gatt.disconnect();
    return true;
  } catch (error) {
    console.error("Bluetooth print error:", error);
    alert("فشلت الطباعة: " + (error as Error).message);
    return false;
  }
}

/**
 * طباعة مستند عبر نافذة الطباعة الافتراضية للمتصفح
 */
export function printViaBrowser(elementId: string): boolean {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error("Print element not found:", elementId);
    return false;
  }

  // استخدام دالة الطباعة بالمتصفح
  window.print();
  return true;
}
