function checksum(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function zipSkill(name, markdown) {
  const encoder = new TextEncoder();
  const path = encoder.encode(name + '/SKILL.md');
  const contents = encoder.encode(markdown);
  const crc = checksum(contents);
  const localHeaderLength = 30;
  const directoryStart = localHeaderLength + path.length + contents.length;
  const directoryLength = 46 + path.length;
  const endStart = directoryStart + directoryLength;
  const bytes = new Uint8Array(endStart + 22);
  const view = new DataView(bytes.buffer);
  const word = (offset, value) => view.setUint16(offset, value, true);
  const long = (offset, value) => view.setUint32(offset, value, true);

  long(0, 0x04034b50);
  word(4, 20);
  word(12, 33);
  long(14, crc);
  long(18, contents.length);
  long(22, contents.length);
  word(26, path.length);
  bytes.set(path, localHeaderLength);
  bytes.set(contents, localHeaderLength + path.length);

  long(directoryStart, 0x02014b50);
  word(directoryStart + 4, 20);
  word(directoryStart + 6, 20);
  word(directoryStart + 14, 33);
  long(directoryStart + 16, crc);
  long(directoryStart + 20, contents.length);
  long(directoryStart + 24, contents.length);
  word(directoryStart + 28, path.length);
  bytes.set(path, directoryStart + 46);

  long(endStart, 0x06054b50);
  word(endStart + 8, 1);
  word(endStart + 10, 1);
  long(endStart + 12, directoryLength);
  long(endStart + 16, directoryStart);
  return bytes;
}
