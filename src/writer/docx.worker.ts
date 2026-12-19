import { importDocx } from "./importDocx";
self.onmessage = async ({ data }: { data: File }) => {
  try {
    self.postMessage(await importDocx(data));
  } catch {
    self.postMessage(null);
  }
};
