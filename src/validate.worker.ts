import { checked, limit } from "./backup";
self.onmessage = async ({ data }: { data: File }) => {
  try {
    if (data.size > limit) throw Error();
    self.postMessage(await checked(JSON.parse(await data.text())));
  } catch {
    self.postMessage(null);
  }
};
