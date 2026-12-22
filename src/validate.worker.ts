import { checked, limit } from "./backup";
self.onmessage = async ({ data }: { data: File }) => {
  try {
    if (data.size > limit) throw Error();
    self.postMessage(
      await checked(
        JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(
            await data.arrayBuffer(),
          ),
        ),
      ),
    );
  } catch {
    self.postMessage(null);
  }
};
