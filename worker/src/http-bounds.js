/** Stop reading oversized HTTP bodies before buffering the entire stream. */
export async function readBoundedBytes(message, maximumBytes) {
  const length = message.headers.get('content-length');
  if (length !== null && Number(length) > maximumBytes) {
    void message.body?.cancel().catch(() => {});
    throw new RangeError('HTTP body exceeds the guide limit.');
  }
  if (!message.body) return new Uint8Array();
  const reader = message.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maximumBytes) {
        void reader.cancel().catch(() => {});
        throw new RangeError('HTTP body exceeds the guide limit.');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

export async function readBoundedJson(message, maximumBytes) {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readBoundedBytes(message, maximumBytes)));
}
