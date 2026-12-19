import { validate, limit } from "./backup";
self.onmessage = async ({ data }: { data: File }) => {
  try {
    if (data.size > limit) throw Error();
    self.postMessage(validate(JSON.parse(await data.text())));
  } catch {
    self.postMessage(null);
  }
};
