const { heicTo } = vi.hoisted(() => ({ heicTo: vi.fn() }));
vi.mock("heic-to/next", () => ({ heicTo }));

import { convertHeicToJpeg, isHeicFile } from "../heic";

const file = (name: string, type = "") => new File(["x"], name, { type });
const bitmap = { width: 4032, height: 3024, close: vi.fn() };

describe("isHeicFile", () => {
  it.each([
    ["IMG_1.HEIC", "", true],
    ["IMG_1.heif", "", true],
    ["photo", "image/heic", true],
    ["photo.jpg", "image/jpeg", false],
    ["heic.pdf", "application/pdf", false],
  ])("%s (%s): %s", (name, type, expected) => {
    expect(isHeicFile(file(name, type))).toBe(expected);
  });
});

describe("convertHeicToJpeg", () => {
  const drawImage = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    heicTo.mockResolvedValue(bitmap);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage,
    } as never);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) =>
      done(new Blob(["jpeg"], { type: "image/jpeg" }))
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("leaves other photos alone", async () => {
    const jpeg = file("a.jpg", "image/jpeg");
    expect(await convertHeicToJpeg(jpeg)).toBe(jpeg);
  });

  it("makes a smaller JPEG with the decoder when the browser cannot read HEIC", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("unsupported")));
    const result = await convertHeicToJpeg(file("IMG_1.HEIC"));
    expect([result.name, result.type]).toEqual(["IMG_1.jpg", "image/jpeg"]);
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 2048, 1536);
  });

  it("does not need the decoder when the browser reads HEIC itself", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    await convertHeicToJpeg(file("IMG_1.HEIC"));
    expect(heicTo).not.toHaveBeenCalled();
  });
});
